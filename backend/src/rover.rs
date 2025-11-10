use crate::firmware::FirmwareSystem;
use crate::knowledge_link::KnowledgeLink;
use crate::network::NetworkSystem;
use chrono::{DateTime, Duration, Utc};
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use tokio::sync::RwLock;

/// Rover operational mode
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum RoverMode {
    Idle,
    Moving,
    Capturing,
    Analyzing,
    Sleeping,
    SafeMode,
}

/// Rover position on Mars
#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct Position {
    pub latitude: f64,
    pub longitude: f64,
    pub elevation: f64,
    pub heading: f64, // degrees, 0 = North
}

/// Power system state
#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct PowerSystem {
    pub battery_percent: f64,
    pub mmrtg_output: f64, // Watts
    pub consumption: f64,  // Watts
    pub battery_temp: f64, // Celsius
    pub charging: bool,
}

/// Thermal system state
#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct ThermalSystem {
    pub internal_temp: f64, // Celsius
    pub external_temp: f64, // Celsius
    pub radiator_temp: f64, // Celsius
    pub heating_active: bool,
}

/// Communications state
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Communications {
    pub signal_strength: String,
    pub next_relay_window: Option<DateTime<Utc>>,
}

/// Complete rover state
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RoverState {
    pub rover: String,
    pub sol: u32,
    pub mission_time: DateTime<Utc>,
    pub uptime: f64,
    pub mode: RoverMode,
    pub position: Position,
    pub power: PowerSystem,
    pub thermal: ThermalSystem,
    pub communications: Communications,
    pub firmware: FirmwareSystem,
    pub network: NetworkSystem,
    pub knowledge_link: KnowledgeLink,
    pub last_command: Option<String>,
}

impl Default for RoverState {
    fn default() -> Self {
        Self {
            rover: "Lumen MX-1".to_string(),
            sol: 1,
            mission_time: Utc::now(),
            uptime: 86_400.0,
            mode: RoverMode::Idle,
            position: Position {
                latitude: 18.4451,
                longitude: 77.4509,
                elevation: -2540.0,
                heading: 135.0,
            },
            power: PowerSystem {
                battery_percent: 67.0,
                mmrtg_output: 110.0,
                consumption: 75.0,
                battery_temp: 5.0,
                charging: true,
            },
            thermal: ThermalSystem {
                internal_temp: 15.0,
                external_temp: -45.0,
                radiator_temp: -35.0,
                heating_active: false,
            },
            communications: Communications {
                signal_strength: "strong".to_string(),
                next_relay_window: None,
            },
            firmware: FirmwareSystem::new(),
            network: NetworkSystem::new(),
            knowledge_link: KnowledgeLink::default(),
            last_command: None,
        }
    }
}

/// Thread-safe rover state manager
pub type SharedRoverState = Arc<RwLock<RoverState>>;

impl RoverState {
    /// Advance mission and uptime counters by the given number of seconds
    pub fn advance_time(&mut self, delta_seconds: f64) {
        if !delta_seconds.is_finite() || delta_seconds <= 0.0 {
            return;
        }

        self.uptime += delta_seconds;

        let delta = Duration::seconds(delta_seconds.round() as i64);
        self.mission_time = self.mission_time + delta;
    }

    /// Update battery level based on power consumption/generation
    pub fn update_power(&mut self, delta_seconds: f64) {
        let net_power = self.power.mmrtg_output - self.power.consumption;
        let battery_capacity_wh = 500.0; // Watt-hours
        let delta_wh = net_power * (delta_seconds / 3600.0);
        let delta_percent = (delta_wh / battery_capacity_wh) * 100.0;

        self.power.battery_percent = (self.power.battery_percent + delta_percent).clamp(0.0, 100.0);
        self.power.charging = net_power >= 0.0;

        // Battery temperature drifts toward internal temperature with discharge cooling penalty
        let target_battery_temp =
            self.thermal.internal_temp - if self.power.charging { 0.0 } else { 1.5 };
        self.power.battery_temp += (target_battery_temp - self.power.battery_temp) * 0.05;

        // Basic thermal model to keep state within plausible envelope
        if self.thermal.internal_temp < -10.0 {
            self.thermal.heating_active = true;
            self.thermal.internal_temp += 0.6;
        } else if self.thermal.internal_temp > 20.0 {
            self.thermal.heating_active = false;
            self.thermal.internal_temp -= 0.4;
        } else if self.thermal.heating_active {
            self.thermal.internal_temp += 0.2;
        }

        let radiator_target = (self.thermal.external_temp + self.thermal.internal_temp) / 2.0;
        self.thermal.radiator_temp += (radiator_target - self.thermal.radiator_temp) * 0.1;

        // Auto-sleep on low battery
        if self.power.battery_percent < 15.0 && self.mode != RoverMode::Sleeping {
            self.mode = RoverMode::Sleeping;
        }
    }

    /// Check if rover can execute a command
    pub fn can_execute_command(&self) -> bool {
        matches!(self.mode, RoverMode::Idle | RoverMode::Moving)
    }

    /// Set rover to a new operational mode
    pub fn set_mode(&mut self, mode: RoverMode) {
        self.mode = mode;

        // Update power consumption based on mode
        self.power.consumption = match mode {
            RoverMode::Idle => 75.0,
            RoverMode::Moving => 140.0,
            RoverMode::Capturing => 120.0,
            RoverMode::Analyzing => 130.0,
            RoverMode::Sleeping => 10.0,
            RoverMode::SafeMode => 50.0,
        };
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_rover_state_default() {
        let rover = RoverState::default();

        assert_eq!(rover.rover, "Lumen MX-1");
        assert_eq!(rover.sol, 1);
        assert_eq!(rover.mode, RoverMode::Idle);
        assert_eq!(rover.power.battery_percent, 67.0);
        assert_eq!(rover.power.mmrtg_output, 110.0);
        assert_eq!(rover.position.latitude, 18.4451);
        assert_eq!(rover.position.longitude, 77.4509);
        assert_eq!(rover.uptime, 86_400.0);
        assert!(rover.power.charging);
    }

    #[test]
    fn test_power_update() {
        let mut rover = RoverState::default();
        let initial_battery = rover.power.battery_percent;

        // With MMRTG output > consumption, battery should charge
        rover.power.mmrtg_output = 110.0;
        rover.power.consumption = 75.0;
        rover.update_power(10.0); // 10 seconds

        assert!(rover.power.battery_percent > initial_battery);
        assert!(rover.power.charging);
    }

    #[test]
    fn test_auto_sleep_on_low_battery() {
        let mut rover = RoverState::default();
        rover.power.battery_percent = 14.0; // Below 15%
        rover.mode = RoverMode::Idle;

        rover.update_power(1.0);

        assert_eq!(rover.mode, RoverMode::Sleeping);
    }

    #[test]
    fn test_can_execute_command() {
        let mut rover = RoverState::default();

        rover.mode = RoverMode::Idle;
        assert!(rover.can_execute_command());

        rover.mode = RoverMode::Moving;
        assert!(rover.can_execute_command());

        rover.mode = RoverMode::Sleeping;
        assert!(!rover.can_execute_command());

        rover.mode = RoverMode::SafeMode;
        assert!(!rover.can_execute_command());
    }

    #[test]
    fn test_set_mode_updates_power_consumption() {
        let mut rover = RoverState::default();

        rover.set_mode(RoverMode::Idle);
        assert_eq!(rover.power.consumption, 75.0);

        rover.set_mode(RoverMode::Moving);
        assert_eq!(rover.power.consumption, 140.0);

        rover.set_mode(RoverMode::Sleeping);
        assert_eq!(rover.power.consumption, 10.0);
    }

    #[test]
    fn test_advance_time_updates_uptime() {
        let mut rover = RoverState::default();
        let baseline_time = rover.mission_time;

        rover.advance_time(30.0);

        assert!(rover.uptime > 86_400.0);
        assert!(rover.mission_time > baseline_time);
    }
}
