export class OnyxAPIClient {
  constructor(
    private baseUrl: string,
    private apiKey: string,
    private personaId: number
  ) {}

  async createSession(): Promise<string> {
    const res = await fetch(`${this.baseUrl}/api/chat/create-chat-session`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({ persona_id: this.personaId }),
    });

    if (!res.ok) {
      throw new Error(`Onyx createSession failed: ${res.status} ${res.statusText}`);
    }

    const data = await res.json() as any;
    if (!data.chat_session_id) throw new Error('Failed to create Onyx session: no chat_session_id');
    return data.chat_session_id;
  }

  async sendMessage(sessionId: string, message: string): Promise<string> {
    const res = await fetch(`${this.baseUrl}/api/chat/send-chat-message`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({
        chat_session_id: sessionId,
        message,
        retrieval_options: { run_search: 'auto' },
        search_doc_ids: [],
        file_descriptors: [],
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Onyx sendMessage failed: ${res.status} - ${errText}`);
    }

    // Onyx trả về Server-Sent Events (streaming)
    const text = await res.text();
    return this.parseStreamingResponse(text);
  }

  async deleteSession(sessionId: string): Promise<void> {
    try {
      await fetch(`${this.baseUrl}/api/chat/delete-chat-session/${sessionId}`, {
        method: 'DELETE',
        headers: this.headers(),
      });
    } catch (err) {
      console.warn(`[OnyxAPIClient] deleteSession failed: ${err}`);
    }
  }

  private parseStreamingResponse(raw: string): string {
    let fullAnswer = '';
    const lines = raw.split('\n');
    
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      try {
        // Onyx v3.x sends JSON objects per line
        // Some lines might still have "data: " prefix if standard SSE is used
        const jsonStr = trimmed.startsWith('data: ') ? trimmed.replace('data: ', '') : trimmed;
        const packet = JSON.parse(jsonStr);
        
        // Cấu trúc packet mới: { obj: { type: "message_delta", content: "..." } }
        if (packet.obj) {
          const obj = packet.obj;
          
          if (obj.type === 'message_delta' && obj.content) {
            fullAnswer += obj.content;
          }
          else if (obj.type === 'reasoning_delta' && obj.reasoning) {
            // Có thể thêm vào câu trả lời hoặc bỏ qua nếu không muốn hiện reasoning
            // fullAnswer += obj.reasoning; 
          }
          else if ((obj.type === 'deep_research_plan_delta' || obj.type === 'intermediate_report_delta') && obj.content) {
            fullAnswer += obj.content;
          }
        } 
        // Cấu trúc cũ (fallback): { answer_piece: "..." }
        else if (packet.answer_piece) {
          fullAnswer += packet.answer_piece;
        }
      } catch (e) {
        // Bỏ qua các dòng không phải JSON hợp lệ
      }
    }
    
    return fullAnswer.trim();
  }

  private headers(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.apiKey}`,
    };
  }
}
