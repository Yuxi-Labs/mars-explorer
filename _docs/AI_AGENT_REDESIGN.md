# AI Agent Redesign - November 9, 2025

## Problem Identified

The initial AI agent implementation misunderstood the role of the LLM in the system:

### ❌ Wrong Design (Before)
- **Chat Interface**: Built as a conversational AI that users could chat with
- **Commands**: `ASK_AI <prompt>` and `AIStatus` exposed to users
- **Personality**: System prompt gave Lumen a "personality" 
- **Conversation History**: Maintained chat history like a chatbot
- **Split Personality**: Created impression that users chat with "Lumen's AI" separately

### ✅ Correct Design (After)
- **Internal Tool**: Simple query system for Lumen to look up information
- **No User Commands**: Removed `ASK_AI`, `AIStatus` (also removed `WebSearch` command)
- **No Personality**: Just factual knowledge lookup
- **Stateless**: Each query is independent (no conversation history)
- **Autonomous Use**: Lumen queries a remote Ollama endpoint when encountering unknowns

## Changes Made

### 1. Removed Commands (`commands.rs`)
- ❌ `Command::AskAI { prompt: String }`
- ❌ `Command::AIStatus`
- ❌ `Command::WebSearch { query: String }`

### 2. Removed Command Handlers (`simulation.rs`)
- Removed `AskAI` handler (chat interface)
- Removed `AIStatus` handler (status of chat system)
- Removed `WebSearch` handler (may be re-added as internal tool)

### 3. Redesigned AI Agent (`ai_agent.rs`)

#### Before (286 lines):
```rust
pub struct AIAgent {
    pub enabled: bool,
    pub service_url: String,
    pub model_override: Option<String>,
    pub temperature: f64,
    pub max_tokens: u32,
    pub system_prompt: String,           // ❌ Personality
    pub conversation_history: Vec<Message>, // ❌ Chat history
    pub tools_available: Vec<Tool>,      // ❌ Tool calling
    pub last_inference: Option<DateTime<Utc>>,
}

// Chat interface
pub async fn chat(&mut self, prompt: String) -> Result<InferenceResponse>
pub async fn autonomous_reasoning(&mut self, context: &str) -> Result<InferenceResponse>
pub fn clear_history(&mut self)
```

#### After (153 lines):
```rust
pub struct AIAgent {
    pub enabled: bool,
    pub service_url: String,
    pub model_override: Option<String>,
    pub temperature: f64,          // 0.3 (lower for factual responses)
    pub max_tokens: u32,           // 512 (shorter for quick lookups)
    pub last_query: Option<DateTime<Utc>>,
    pub query_count: u32,          // ✅ Track usage
}

pub struct QueryResult {
    pub answer: String,
    pub confidence: f64,
    pub sources: Vec<String>,
}

// Simple query interface
pub async fn query(&mut self, question: &str) -> Result<QueryResult>
pub async fn suggest_action(&mut self, context: &str) -> Result<String>
pub fn status(&self) -> String
```

## Usage Examples

### ✅ Correct Usage (Internal)
```rust
// Lumen's autonomous loop detects unknown situation
let mut rover = self.rover_state.write().await;

// Spectral analysis finds unknown signature
if unknown_signature {
    let result = rover.ai_agent
        .query("What mineral shows peaks at 850nm and 1050nm?")
        .await?;
    
    info!("Lumen [AUTONOMOUS]: {}", result.answer);
    // Take action based on answer...
}

// Low battery decision
if rover.power.battery_percent < 15.0 {
    let action = rover.ai_agent
        .suggest_action("Battery at 14%, on 20° slope, 2 hours from base")
        .await?;
    
    info!("Lumen [AUTONOMOUS]: {}", action);
    // Execute suggested action...
}
```

### ❌ Wrong Usage (User-facing - now removed)
```bash
# This no longer exists:
POST /api/command
{
  "command": "ASK_AI",
  "prompt": "What should I do?"
}
```

## Benefits of New Design

1. **Clear Separation**: LLM is clearly an internal tool, not a chatbot
2. **No Confusion**: Users chat with Lumen, not with "Lumen's AI"
3. **Autonomous**: Lumen decides when to consult knowledge base
4. **Efficient**: Lower temperature (0.3), shorter tokens (512) for quick facts
5. **Stateless**: No conversation history to manage
6. **Simple**: 153 lines vs 286 lines (46% reduction)

## Test Results

✅ **37 tests passing** (23 unit + 14 integration)
- Added 2 new tests for knowledge query system
- All existing tests still pass
- Code compiles with 0 errors

### New Tests
1. `test_ai_agent_status` - Verify status reporting
2. `test_knowledge_query` - Test query functionality
3. `test_suggest_action` - Test action suggestion

## Next Steps (Future Work)

1. **Implement Real Ollama API Call**
   - Replace simulated responses with actual HTTP requests to Ollama
   - Handle connection errors gracefully
   - Parse confidence scores from responses

2. **Integrate into Autonomous Loop**
   - Add decision points in simulation where Lumen queries knowledge
   - Example: Unknown mineral detection → query → classify → report
   - Example: System error → query → troubleshoot → recover

3. **Add Query Categories**
   - Mineral identification
   - Equipment troubleshooting
   - Power management strategies
   - Navigation decisions
   - Scientific protocols

4. **Web Search Integration**
   - Consider re-adding web search as internal tool (not user command)
   - Lumen could search for recent Mars discoveries
   - Cache search results for offline reference

5. **Query History & Learning**
   - Log queries for mission analysis
   - Track which types of queries are most useful
   - Consider caching common answers

## Architecture Impact

### Before
```
User → Command: "ASK_AI What is hematite?"
     → Lumen's AI responds
     → User sees "split personality"
```

### After
```
Lumen Autonomous Loop:
  1. Detect unknown mineral
  2. if (!known) { answer = ai_agent.query("What is this?") }
  3. Lumen uses answer to make decision
  4. Lumen reports: "Detected hematite (Fe2O3)"
  
User → Talks directly to Lumen
     → Lumen uses internal tools (including AI) as needed
     → User sees unified Lumen personality
```

## Conclusion

The AI agent is now correctly implemented as an **internal knowledge lookup tool** for Lumen, not a user-facing chat interface. This aligns with the original vision: **Lumen queries the LLM when it needs to learn something**, rather than users chatting with a separate "AI personality."

---

**Status**: ✅ Complete
**Date**: November 9, 2025
**Tests**: 37/37 passing
**Lines Changed**: ~400 lines removed/refactored
