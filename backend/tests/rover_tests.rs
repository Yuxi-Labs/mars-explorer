use backend::rover::{RoverMode, RoverState};

#[test]
fn test_rover_initialization() {
    let rover = RoverState::default();

    assert_eq!(rover.rover, "Lumen MX-1");
    assert_eq!(rover.sol, 1);
    assert_eq!(rover.mode, RoverMode::Idle);
    assert_eq!(rover.position.latitude, 18.4451);
    assert_eq!(rover.position.longitude, 77.4509);
    assert_eq!(rover.position.elevation, -2540.0);
    assert_eq!(rover.position.heading, 135.0);
    assert_eq!(rover.power.battery_percent, 67.0);
    assert_eq!(rover.power.mmrtg_output, 110.0);
    assert_eq!(rover.power.consumption, 75.0);
}

#[test]
fn test_rover_power_charging() {
    let mut rover = RoverState::default();
    let initial_battery = rover.power.battery_percent;

    // Set MMRTG output higher than consumption
    rover.power.mmrtg_output = 110.0;
    rover.power.consumption = 75.0;

    // Update power for 60 seconds
    rover.update_power(60.0);

    // Battery should have charged
    assert!(rover.power.battery_percent > initial_battery);
}

#[test]
fn test_rover_power_discharging() {
    let mut rover = RoverState::default();
    let initial_battery = rover.power.battery_percent;

    // Set consumption higher than MMRTG output
    rover.power.mmrtg_output = 110.0;
    rover.power.consumption = 150.0;

    // Update power for 60 seconds
    rover.update_power(60.0);

    // Battery should have discharged
    assert!(rover.power.battery_percent < initial_battery);
}

#[test]
fn test_rover_auto_sleep() {
    let mut rover = RoverState::default();
    rover.power.battery_percent = 14.0; // Below threshold
    rover.mode = RoverMode::Idle;

    rover.update_power(1.0);

    // Should enter sleep mode
    assert_eq!(rover.mode, RoverMode::Sleeping);
}

#[test]
fn test_rover_mode_power_consumption() {
    let mut rover = RoverState::default();

    rover.set_mode(RoverMode::Idle);
    assert_eq!(rover.power.consumption, 75.0);
    assert_eq!(rover.mode, RoverMode::Idle);

    rover.set_mode(RoverMode::Moving);
    assert_eq!(rover.power.consumption, 140.0);
    assert_eq!(rover.mode, RoverMode::Moving);

    rover.set_mode(RoverMode::Capturing);
    assert_eq!(rover.power.consumption, 120.0);

    rover.set_mode(RoverMode::Analyzing);
    assert_eq!(rover.power.consumption, 130.0);

    rover.set_mode(RoverMode::Sleeping);
    assert_eq!(rover.power.consumption, 10.0);

    rover.set_mode(RoverMode::SafeMode);
    assert_eq!(rover.power.consumption, 50.0);
}

#[test]
fn test_rover_can_execute_command() {
    let mut rover = RoverState::default();

    // Idle and Moving modes can execute commands
    rover.mode = RoverMode::Idle;
    assert!(rover.can_execute_command());

    rover.mode = RoverMode::Moving;
    assert!(rover.can_execute_command());

    // Other modes cannot execute commands
    rover.mode = RoverMode::Capturing;
    assert!(!rover.can_execute_command());

    rover.mode = RoverMode::Analyzing;
    assert!(!rover.can_execute_command());

    rover.mode = RoverMode::Sleeping;
    assert!(!rover.can_execute_command());

    rover.mode = RoverMode::SafeMode;
    assert!(!rover.can_execute_command());
}
