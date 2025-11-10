# Lumen MX-1: AI Features Quick Start Guide

**Version:** 2.0  
**Date:** November 9, 2025  

---

## 🤖 Getting Started with AI-Powered Mars Exploration

Lumen MX-1 is now equipped with advanced AI capabilities powered by a **remote Ollama-compatible service**, making it the first Mars rover that can think, learn, and use the internet without carrying the large language model onboard.

---

## Prerequisites

### 1. Connect to a Managed Ollama Endpoint (recommended)

- Provision an Ollama-compatible service in mission control or the cloud (Yuxi Labs uses a managed deployment).
- Set the rover backend environment variables:

```bash
AI_SERVICE_URL=https://your-managed-ollama-endpoint.example.com
# AI_MODEL=llama3.2:3b
# (Optional override – omit to rely on the service's loaded model)
```

- Ensure the endpoint is reachable from the rover network and secured with mission access controls.

### 2. (Optional) Run Ollama Locally for Development

```bash
# Linux/macOS
curl https://ollama.ai/install.sh | sh

# Windows (use WSL or download from ollama.ai)
# Or use Docker:
docker run -d -v ollama:/root/.ollama -p 11434:11434 --name ollama ollama/ollama
```

### 3. (Optional) Pull the LLM Model Locally

```bash
# Pull the default model (llama3.2:3b - lightweight, fast)
ollama pull llama3.2:3b

# OR use a more powerful model:
ollama pull llama3.2:8b   # Better reasoning, more resources
ollama pull mistral       # Alternative model
```

### 4. (Optional) Start Local Ollama Server

```bash
# Start the Ollama service
ollama serve

# Verify it's running
curl http://localhost:11434/api/tags

# You should see your installed models
```

> ℹ️ Replace `http://localhost:11434` with your remote endpoint when working against the managed service. The localhost check is only required when you spin up Ollama for development.

---

## 🚀 Using AI Commands

### 1. Check AI Status

```bash
POST /api/command
{
  "command": "AI_STATUS"
}
```

**Response:**
```
AI Agent Status:
Enabled: true
Model Override: remote default
Endpoint: https://your-managed-ollama-endpoint.example.com
Temperature: 0.7
Tools Available: 6
Conversation History: 0 messages
Last Inference: None
```

### 2. Chat with Lumen

```bash
POST /api/command
{
  "command": "ASK_AI What should I explore next?"
}
```

**Lumen's Response:**
```
Lumen [AI]: Based on my current battery level (67%) and position, I recommend:

1. Moving 12 meters northeast to the interesting rock formation
2. Capturing high-resolution photos from multiple angles
3. Deploying the APXS spectrometer for composition analysis
4. Comparing results with similar formations in my database

This will take approximately 25 minutes and consume 3% battery.
Shall I proceed with this plan?
```

### 3. Web Search

```bash
POST /api/command
{
  "command": "WEB_SEARCH Mars hematite concretions"
}
```

**Response:**
```
Search results for 'Mars hematite concretions':
1. NASA's Discovery of Mars "Blueberries"
   Small, round, iron-rich concretions found by Opportunity rover...
2. Geological Significance of Hematite on Mars
   Hematite formations indicate past water activity...
3. Comparing Martian and Terrestrial Hematite
   Similarities suggest ancient aqueous environments...
```

### 4. Check Network Connectivity

```bash
POST /api/command
{
  "command": "CHECK_NETWORK"
}
```

**Response:**
```
Network Status:
Connected: true
Type: LocalWiFi
Bandwidth: 1000 kbps
Latency: 10 ms
Data TX: 0.45 MB
Data RX: 12.30 MB
Last Check: 2025-11-09 01:32 UTC
```

### 5. Firmware Management

```bash
# Check firmware status
POST /api/command
{
  "command": "CHECK_FIRMWARE"
}

# Update specific component
POST /api/command
{
  "command": "UPDATE_FIRMWARE ai_agent"
}
```

---

## 💡 Example AI Scenarios

### Scenario 1: Autonomous Scientific Discovery

**Context:** Lumen detects unusual spectral signature

```
[10:30 UTC] Lumen [AUTONOMOUS]: Unusual spectral signature detected
[10:30 UTC] Lumen [AI]: Initiating autonomous analysis...

[AI Tool Calls]
1. capture_photo → Success
2. web_search "olivine spectral signature Mars" → Found 15 papers
3. analyze_sample → Composition: MgFeSiO4 (olivine)

[10:32 UTC] Lumen [AI]: Assessment: High-priority discovery. 
Olivine indicates water-rock interaction. Recommended: Extended analysis.
```

### Scenario 2: Adaptive Power Management

```
ASK_AI: "Battery is at 18% and night is approaching. What should I do?"

Lumen [AI]: [Thinking]
1. Analyzing power budget
2. Checking weather forecast
3. Planning optimal sleep schedule

Based on current conditions:
- Current: 18% battery
- MMRTG: 110W continuous
- Night: 6 hours remaining
- Dust storm probability: 12%

Recommendation:
1. Complete current task (5 min)
2. Move to sun-facing slope for morning solar gain
3. Enter sleep mode immediately
4. Wake at 06:00 local time (battery will be ~35%)

[Tool: move_rover] → Moving 8m to optimal position
[Tool: sleep] → Entering low-power mode
```

### Scenario 3: Self-Diagnosis & Repair

```
[14:20 UTC] Lumen [SYSTEM]: Warning - Thermal anomaly in science module

Lumen [AI]: [Analyzing]
1. Reading thermal telemetry
2. Searching troubleshooting database
3. Checking environmental conditions

[Tool: web_search "APXS thermal management"]
[Tool: read_environment] → Ext: -52°C, Int: 23°C

Diagnosis: Normal operating temperature for APXS during analysis.
Action: No intervention needed. Updating alert thresholds.

[Tool: update_firmware thermal] → Threshold updated to 25°C
```

### Scenario 4: Learning from Internet

```
ASK_AI: "I found a rock with layers. What does this tell us?"

Lumen [AI]: Let me research current understanding of layered formations on Mars.

[Tool: web_search "Mars sedimentary layers geological significance"]

Based on recent research:

Layered rocks on Mars indicate:
1. Ancient water deposition (lakes or seas)
2. Wind-blown sediments over time
3. Volcanic ash deposits
4. Cyclical climate changes

The layering you're seeing suggests this area was once:
- Submerged under water, OR
- Subject to repeated wind/dust deposition

I recommend:
1. High-resolution imagery of layer boundaries
2. Spectral analysis of different layers
3. Measuring layer thickness (indicates time scale)
4. Comparing with similar formations in Gale Crater

Shall I proceed with detailed analysis?
```

---

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the backend directory:

```bash
# Remote AI Service
AI_SERVICE_URL=https://your-managed-ollama-endpoint.example.com
# AI_MODEL=llama3.2:3b
# (Optional override – leave unset to let the remote service choose its active model)
AI_TEMPERATURE=0.7
AI_MAX_TOKENS=2048
AI_ENABLED=true

# Network Configuration
NETWORK_TIMEOUT=30
MAX_BANDWIDTH_KBPS=1000

# Firmware Update Server
FIRMWARE_UPDATE_URL=https://mission-control.mars-explorer.io/updates
```

### Changing AI Model

Edit `backend/src/ai_agent.rs`:

```rust
impl Default for AIAgent {
  fn default() -> Self {
    Self {
      enabled: true,
      service_url: "https://ollama.your-cloud-endpoint.example.com".to_string(),
            model_override: Some("llama3.2:8b".to_string()), // Override remote default if needed
      temperature: 0.8, // Adjust creativity (0.0-1.0)
      max_tokens: 4096, // Increase for longer responses
      // ...
    }
  }
}
```

---

## 🧪 Testing AI Integration

### 1. Simple Chat Test

```bash
curl -X POST http://localhost:8080/api/command \
  -H "Content-Type: application/json" \
  -d '{"command": "ASK_AI Hello Lumen, introduce yourself"}'
```

**Expected Response:**
```json
{
  "id": "cmd_001",
  "command": "ASK_AI Hello Lumen, introduce yourself",
  "status": "completed",
  "result": "Lumen [AI]: Hello! I'm Lumen MX-1, an autonomous Mars exploration rover. I'm currently at coordinates 18.4462°N, 77.5070°E in Jezero Crater. My mission is to explore Mars, conduct scientific research, and search for signs of ancient life. I'm equipped with cameras, spectrometers, and subsurface radar. I can also access the internet to enhance my knowledge! How can I assist you today?"
}
```

### 2. Tool Calling Test

```bash
curl -X POST http://localhost:8080/api/command \
  -H "Content-Type: application/json" \
  -d '{"command": "ASK_AI Check your battery and environment, then tell me what you recommend doing next"}'
```

**Expected:** AI will call `read_environment` tool and provide recommendations

### 3. Web Search Test

```bash
curl -X POST http://localhost:8080/api/command \
  -H "Content-Type: application/json" \
  -d '{"command": "WEB_SEARCH Mars Jezero Crater delta"}'
```

---

## 📚 Available AI Tools

Lumen's AI can call these functions autonomously:

| Tool | Description | Parameters | Example |
|------|-------------|------------|---------|
| **move_rover** | Navigate to new position | distance, heading | Move 10m at 45° |
| **capture_photo** | Take photograph | direction | Photo forward view |
| **analyze_sample** | Run spectrometer | none | APXS composition |
| **read_environment** | Check sensors | none | Temp, battery, status |
| **web_search** | Search internet | query | "Mars geology" |
| **update_firmware** | Check/install updates | component | Update ai_agent |

---

## 🎯 Best Practices

### 1. Prompt Engineering

**Good Prompts:**
```
✅ "Analyze my current situation and recommend next actions"
✅ "What's the scientific significance of this composition data?"
✅ "Search for recent research about this type of formation"
✅ "Plan an optimal path to that target considering my battery"
```

**Poor Prompts:**
```
❌ "Hi"
❌ "What's up?"
❌ "Tell me about cats"  (Off-mission)
```

### 2. Conversation Context

The AI maintains conversation history, so you can follow up:

```
USER: "ASK_AI What's my battery level?"
LUMEN: "Your battery is at 67%."

USER: "ASK_AI Is that enough to reach the rock formation?"
LUMEN: "Yes, the formation is 12m away. At 5cm/s, that's 4 minutes..."
```

### 3. Internet Usage

Be mindful that web searches consume bandwidth:

```bash
# Check data usage
POST /api/command {"command": "CHECK_NETWORK"}

# Response shows:
# Data TX: 1.2 MB
# Data RX: 45.7 MB
```

---

## 🐛 Troubleshooting

### Problem: "AI inference failed: Connection refused"

**Solution:**
```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# If not, start it:
ollama serve

# Or restart Docker container:
docker restart ollama
```

### Problem: "Model not found: llama3.2:3b"

**Solution:**
```bash
# Pull the model
ollama pull llama3.2:3b

# Verify it's available
ollama list
```

### Problem: AI responses are slow

**Solutions:**
1. Use smaller model: `llama3.2:3b` instead of `llama3.2:8b`
2. Reduce max_tokens in config
3. Check CPU/GPU usage
4. Ensure Ollama has adequate resources

### Problem: Web search returns no results

**Solution:**
```bash
# Check network connectivity
POST /api/command {"command": "CHECK_NETWORK"}

# Verify internet access
curl https://api.github.com
```

---

## 🔮 Future Enhancements

**Planned for Phase 3:**
- [ ] Vision AI - AI analysis of rover camera images
- [ ] Multi-agent collaboration - Multiple rovers sharing knowledge
- [ ] Fine-tuned models - Custom LLMs trained on Mars data
- [ ] Autonomous mission planning - AI generates multi-sol activity plans
- [ ] Real-time learning - AI updates knowledge from mission results
- [ ] Voice interface - Natural language mission control

---

## 📖 Additional Resources

- **Ollama Documentation:** https://ollama.ai/docs
- **Model Library:** https://ollama.ai/library
- **Mars Rover Analogs:** NASA's Curiosity and Perseverance missions
- **LLM Tool Calling:** https://ollama.ai/blog/tool-support

---

## 🚀 Quick Command Reference

```bash
# AI Commands
AI_STATUS                              # Check AI configuration
ASK_AI <prompt>                        # Chat with Lumen
WEB_SEARCH <query>                     # Search internet

# Network Commands  
CHECK_NETWORK                          # Test connectivity

# Firmware Commands
CHECK_FIRMWARE                         # Check versions
UPDATE_FIRMWARE <component>            # Install updates

# Example Session
curl -X POST http://localhost:8080/api/command -H "Content-Type: application/json" \
  -d '{"command": "AI_STATUS"}'

curl -X POST http://localhost:8080/api/command -H "Content-Type: application/json" \
  -d '{"command": "ASK_AI Tell me about my current mission objectives"}'

curl -X POST http://localhost:8080/api/command -H "Content-Type: application/json" \
  -d '{"command": "WEB_SEARCH Mars ancient water evidence"}'
```

---

**Lumen MX-1 Mission Control**  
**"The first Mars rover that can Google things"** 🚀🔴🤖
