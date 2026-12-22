import { WhatsAppContact, WhatsAppMessage, WhatsAppIntentResult, WhatsAppVoiceStatus } from '../types';
import { voiceService } from './voiceService';
import { liveAudioService } from './liveAudioService';

interface WhatsAppServiceListener {
  onMessagesChange: (messages: WhatsAppMessage[], unreadCount: number) => void;
  onContactsChange: (contacts: WhatsAppContact[]) => void;
  onVoiceStatusChange: (status: WhatsAppVoiceStatus) => void;
  onPendingConfirmationChange: (pending: { contactName: string; phoneNumber?: string; messageText: string } | null) => void;
  onDisambiguationChange: (options: { contactName: string; contacts: WhatsAppContact[]; pendingText: string } | null) => void;
  onError: (errorMessage: string) => void;
}

const LOCAL_STORAGE_MESSAGES_KEY = 'vertexa_whatsapp_messages_v2';
const LOCAL_STORAGE_CONTACTS_KEY = 'vertexa_whatsapp_contacts_v2';

class WhatsAppService {
  private messages: WhatsAppMessage[] = [];
  private contacts: WhatsAppContact[] = [];
  private listeners: Set<Partial<WhatsAppServiceListener>> = new Set();
  private eventSource: EventSource | null = null;
  private ws: WebSocket | null = null;
  private voiceStatus: WhatsAppVoiceStatus = 'idle';
  private pendingConfirmation: { contactName: string; phoneNumber?: string; messageText: string } | null = null;
  private pendingDisambiguation: { contactName: string; contacts: WhatsAppContact[]; pendingText: string } | null = null;
  private isAutoReadAloudEnabled: boolean = true;
  private lastSentSummary: string = 'پیغام بھیج دیا گیا ہے سر۔';

  constructor() {
    this.loadFromStorage();
  }

  public init() {
    this.fetchContacts();
    this.fetchMessages();
    this.initRealtimeConnection();
  }

  public subscribe(listener: Partial<WhatsAppServiceListener>) {
    this.listeners.add(listener);
    // Immediate state push
    listener.onMessagesChange?.(this.messages, this.getUnreadCount());
    listener.onContactsChange?.(this.contacts);
    listener.onVoiceStatusChange?.(this.voiceStatus);
    listener.onPendingConfirmationChange?.(this.pendingConfirmation);
    listener.onDisambiguationChange?.(this.pendingDisambiguation);

    return () => {
      this.listeners.delete(listener);
    };
  }

  public setVoiceStatus(status: WhatsAppVoiceStatus) {
    this.voiceStatus = status;
    for (const l of this.listeners) {
      l.onVoiceStatusChange?.(status);
    }
  }

  public getVoiceStatus(): WhatsAppVoiceStatus {
    return this.voiceStatus;
  }

  public getMessages(): WhatsAppMessage[] {
    return this.messages;
  }

  public getContacts(): WhatsAppContact[] {
    return this.contacts;
  }

  public getPendingConfirmation() {
    return this.pendingConfirmation;
  }

  public getPendingDisambiguation() {
    return this.pendingDisambiguation;
  }

  public getUnreadCount(): number {
    return this.messages.filter((m) => m.direction === 'incoming' && m.status === 'unread').length;
  }

  public setAutoReadAloud(enabled: boolean) {
    this.isAutoReadAloudEnabled = enabled;
  }

  // Real-time EventSource & WebSocket Relay
  private initRealtimeConnection() {
    // 1. Server-Sent Events stream
    try {
      if (this.eventSource) {
        this.eventSource.close();
      }
      this.eventSource = new EventSource('/api/whatsapp/events');
      this.eventSource.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data);
          this.handleIncomingSocketEvent(data);
        } catch (err) {}
      };
      this.eventSource.onerror = () => {
        // Fallback retry
      };
    } catch (e) {
      console.warn('[WhatsApp Service] EventSource initialization notice:', e);
    }
  }

  // Handle incoming push event from backend
  public handleIncomingSocketEvent(data: any) {
    if (data.type === 'WHATSAPP_INCOMING' && data.message) {
      const msg: WhatsAppMessage = data.message;

      // Add to messages if not already present
      if (!this.messages.some((m) => m.id === msg.id)) {
        this.messages = [msg, ...this.messages];
        this.saveToStorage();
        this.notifyMessagesChange();
      }

      // Update contact last message & unread count
      if (data.contact) {
        const contactIdx = this.contacts.findIndex((c) => c.phoneNumber === data.contact.phoneNumber || c.id === data.contact.id);
        if (contactIdx >= 0) {
          this.contacts[contactIdx] = {
            ...this.contacts[contactIdx],
            lastMessage: msg.messageText,
            lastTimestamp: msg.timestamp,
            unreadCount: (this.contacts[contactIdx].unreadCount || 0) + 1,
          };
        } else {
          this.contacts = [data.contact, ...this.contacts];
        }
        this.saveToStorage();
        this.notifyContactsChange();
      }

      // Read aloud automatically using TTS in the same language as the message!
      // Format: "Ahmed ka message: kal meeting 5 baje hai"
      if (this.isAutoReadAloudEnabled) {
        const spokenAlert = data.readAloudText || `${msg.senderName} کا پیغام: ${msg.messageText}`;
        if (liveAudioService.getIsActive()) {
          // When Gemini Live is active, it is the ONLY brain and voice
          liveAudioService.sendTextDirective(`Read this incoming WhatsApp alert to the user now: "${spokenAlert}"`);
        } else {
          this.setVoiceStatus('speaking');
          voiceService.speak(spokenAlert).finally(() => {
            this.setVoiceStatus('idle');
          });
        }
      }
    } else if (data.type === 'WHATSAPP_OUTGOING' && data.message) {
      const msg: WhatsAppMessage = data.message;
      if (!this.messages.some((m) => m.id === msg.id)) {
        this.messages = [msg, ...this.messages];
        this.saveToStorage();
        this.notifyMessagesChange();
      }
    }
  }

  // Load from backend
  public async fetchContacts() {
    try {
      const res = await fetch('/api/whatsapp/contacts');
      if (res.ok) {
        const data = await res.json();
        if (data.contacts && Array.isArray(data.contacts)) {
          // Merge with stored contacts
          const merged = [...data.contacts];
          for (const c of this.contacts) {
            if (!merged.some((m) => m.phoneNumber === c.phoneNumber)) {
              merged.push(c);
            }
          }
          this.contacts = merged;
          this.saveToStorage();
          this.notifyContactsChange();
        }
      }
    } catch (e) {
      console.warn('[WhatsApp Service] Fetch contacts notice:', e);
    }
  }

  public async fetchMessages() {
    try {
      const res = await fetch('/api/whatsapp/messages');
      if (res.ok) {
        const data = await res.json();
        if (data.messages && Array.isArray(data.messages)) {
          const serverMsgs: WhatsAppMessage[] = data.messages;
          const map = new Map<string, WhatsAppMessage>();
          for (const m of serverMsgs) map.set(m.id, m);
          for (const m of this.messages) {
            if (!map.has(m.id)) map.set(m.id, m);
          }
          this.messages = Array.from(map.values()).sort((a, b) => (b.timestamp > a.timestamp ? 1 : -1));
          this.saveToStorage();
          this.notifyMessagesChange();
        }
      }
    } catch (e) {
      console.warn('[WhatsApp Service] Fetch messages notice:', e);
    }
  }

  // Process Urdu / Roman Urdu Voice Command
  public async processVoiceCommand(transcriptText: string): Promise<WhatsAppIntentResult> {
    const trimmed = transcriptText.trim();
    if (!trimmed) {
      return { intent: 'unknown' };
    }

    this.setVoiceStatus('listening');

    try {
      const response = await fetch('/api/whatsapp/parse-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command: trimmed,
          pendingConfirmation: Boolean(this.pendingConfirmation),
          pendingMessage: this.pendingConfirmation,
          recentMessages: this.messages.slice(0, 5),
        }),
      });

      if (!response.ok) {
        throw new Error(`Intent parser returned ${response.status}`);
      }

      const result: WhatsAppIntentResult & {
        requires_confirmation?: boolean;
        phoneNumber?: string;
        pending_message?: string;
      } = await response.json();

      // Handle Intent: confirm_send ("haan / yes / bhej do")
      if (result.intent === 'confirm_send') {
        if (this.pendingConfirmation) {
          const { contactName, phoneNumber, messageText } = this.pendingConfirmation;
          this.setVoiceStatus('sending');
          await this.executeSendMessage(contactName, phoneNumber || '', messageText);
          this.pendingConfirmation = null;
          this.notifyPendingConfirmationChange();
          voiceService.speak(this.lastSentSummary);
        } else {
          voiceService.speak('Koi pending message nahi mila.');
        }
        this.setVoiceStatus('idle');
        return result;
      }

      // Handle Intent: cancel_send ("nahi / cancel")
      if (result.intent === 'cancel_send') {
        this.pendingConfirmation = null;
        this.pendingDisambiguation = null;
        this.notifyPendingConfirmationChange();
        this.notifyDisambiguationChange();
        voiceService.speak('Message cancel kar diya gaya.');
        this.setVoiceStatus('idle');
        return result;
      }

      // Handle Contact Not Found error
      if (result.error === 'contact_not_found') {
        this.setVoiceStatus('speaking');
        voiceService.speakError('contact_not_found');
        return result;
      }

      // Handle Disambiguation ("Konsy wala Ahmed? Ahmed Ali ya Ahmed Khan?")
      if (result.intent === 'disambiguate_contact' && result.matching_contacts) {
        this.pendingDisambiguation = {
          contactName: result.contact || '',
          contacts: result.matching_contacts,
          pendingText: result.pending_message || '',
        };
        this.notifyDisambiguationChange();
        this.setVoiceStatus('speaking');
        if (result.speech_prompt) {
          await voiceService.speak(result.speech_prompt);
        }
        this.setVoiceStatus('waiting_confirmation');
        return result;
      }

      // Immediate Execution: send straight away, no confirmation step
      if (result.intent === 'send_message' || result.intent === 'reply_message') {
        if (result.contact && result.message_text) {
          const ok = await this.executeSendMessage(result.contact, result.phoneNumber || '', result.message_text);
          this.setVoiceStatus('speaking');
          if (ok) await voiceService.speak(this.lastSentSummary);
          this.setVoiceStatus('idle');
          return result;
        }
      }

      // Handle read last message
      if (result.intent === 'read_last_message') {
        this.setVoiceStatus('speaking');
        if (result.speech_prompt) {
          await voiceService.speak(result.speech_prompt);
        }
        this.setVoiceStatus('idle');
        return result;
      }

      // Handle read unread messages
      if (result.intent === 'read_unread_messages') {
        this.setVoiceStatus('speaking');
        if (result.speech_prompt) {
          await voiceService.speak(result.speech_prompt);
        }
        this.setVoiceStatus('idle');
        return result;
      }

      // If speech prompt provided
      if (result.speech_prompt) {
        this.setVoiceStatus('speaking');
        await voiceService.speak(result.speech_prompt);
      }

      this.setVoiceStatus('idle');
      return result;
    } catch (err: any) {
      console.error('[WhatsApp Service] Intent parse error:', err);
      this.setVoiceStatus('idle');
      voiceService.speak('Samajh nahi aaya, barah e karam dobara boliye.');
      return { intent: 'unknown', error: err.message };
    }
  }

  // Execute sending WhatsApp message via backend Cloud API
  public async executeSendMessage(contactName: string, phoneNumber: string, messageText: string): Promise<boolean> {
    try {
      this.setVoiceStatus('sending');

      const response = await fetch('/api/whatsapp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contactName,
          phoneNumber,
          messageText,
        }),
      });

      const data = await response.json().catch(() => ({} as any));
      if (!response.ok) {
        const reason = data?.error || `Send endpoint returned ${response.status}`;
        this.setVoiceStatus('speaking');
        await voiceService.speak(reason);
        throw new Error(reason);
      }

      if (data.message) {
        this.messages = [data.message, ...this.messages.filter((m) => m.id !== data.message.id)];
        this.saveToStorage();
        this.notifyMessagesChange();
      }
      this.lastSentSummary = `${data.message?.recipientName || contactName} کو "${messageText}" کا پیغام بھیج دیا گیا ہے سر۔`;

      return true;
    } catch (err: any) {
      console.error('[WhatsApp Service] Send message failed:', err);
      return false;
    } finally {
      this.setVoiceStatus('idle');
    }
  }

  // Manual Confirmation
  public async confirmPendingSend(): Promise<void> {
    if (this.pendingConfirmation) {
      const { contactName, phoneNumber, messageText } = this.pendingConfirmation;
      this.pendingConfirmation = null;
      this.notifyPendingConfirmationChange();
      await this.executeSendMessage(contactName, phoneNumber || '', messageText);
      voiceService.speak(this.lastSentSummary);
    }
  }

  // Manual Cancel
  public cancelPendingSend(): void {
    this.pendingConfirmation = null;
    this.pendingDisambiguation = null;
    this.notifyPendingConfirmationChange();
    this.notifyDisambiguationChange();
    voiceService.speak('Message cancel kar diya gaya.');
    this.setVoiceStatus('idle');
  }

  // Disambiguation selection ("Konsy wala Ahmed")
  public selectDisambiguatedContact(contact: WhatsAppContact) {
    if (this.pendingDisambiguation) {
      const msgText = this.pendingDisambiguation.pendingText;
      this.pendingDisambiguation = null;
      this.notifyDisambiguationChange();

      this.pendingConfirmation = {
        contactName: contact.name,
        phoneNumber: contact.phoneNumber,
        messageText: msgText,
      };
      this.notifyPendingConfirmationChange();

      // Read back confirmation for selected contact
      this.setVoiceStatus('speaking');
      const confirmationSpeech = `${contact.name} ko bhej raha hoon: '${msgText}'. Bhej doon?`;
      voiceService.speak(confirmationSpeech).then(() => {
        this.setVoiceStatus('waiting_confirmation');
      });
    }
  }

  // Simulate incoming message for instant live testing & TTS verify
  public async simulateIncoming(senderName: string, messageText: string, phoneNumber?: string) {
    try {
      const response = await fetch('/api/whatsapp/simulate-incoming', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName,
          messageText,
          phoneNumber: phoneNumber || '+923001234567',
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.message) {
          this.handleIncomingSocketEvent({
            type: 'WHATSAPP_INCOMING',
            message: data.message,
            readAloudText: data.readAloudText,
            language: data.message.language,
          });
        }
      }
    } catch (e) {
      console.warn('[WhatsApp Service] Simulation error:', e);
    }
  }

  // Mark messages from contact as read
  public async markContactRead(contactName: string, phoneNumber?: string) {
    try {
      await fetch('/api/whatsapp/mark-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contactName, phoneNumber }),
      });

      this.messages = this.messages.map((m) => {
        if (m.senderName.toLowerCase() === contactName.toLowerCase() || (phoneNumber && m.senderPhone === phoneNumber)) {
          return { ...m, status: 'read' };
        }
        return m;
      });

      this.contacts = this.contacts.map((c) => {
        if (c.name.toLowerCase() === contactName.toLowerCase() || (phoneNumber && c.phoneNumber === phoneNumber)) {
          return { ...c, unreadCount: 0 };
        }
        return c;
      });

      this.saveToStorage();
      this.notifyMessagesChange();
      this.notifyContactsChange();
    } catch (e) {}
  }

  // Local Storage Persistence per contact
  private loadFromStorage() {
    try {
      const storedMsgs = localStorage.getItem(LOCAL_STORAGE_MESSAGES_KEY);
      if (storedMsgs) {
        this.messages = JSON.parse(storedMsgs);
      }
      const storedContacts = localStorage.getItem(LOCAL_STORAGE_CONTACTS_KEY);
      if (storedContacts) {
        this.contacts = JSON.parse(storedContacts);
      }
    } catch (e) {}
  }

  private saveToStorage() {
    try {
      localStorage.setItem(LOCAL_STORAGE_MESSAGES_KEY, JSON.stringify(this.messages.slice(0, 100)));
      localStorage.setItem(LOCAL_STORAGE_CONTACTS_KEY, JSON.stringify(this.contacts));
    } catch (e) {}
  }

  private notifyMessagesChange() {
    const unread = this.getUnreadCount();
    for (const l of this.listeners) {
      l.onMessagesChange?.(this.messages, unread);
    }
  }

  private notifyContactsChange() {
    for (const l of this.listeners) {
      l.onContactsChange?.(this.contacts);
    }
  }

  private notifyPendingConfirmationChange() {
    for (const l of this.listeners) {
      l.onPendingConfirmationChange?.(this.pendingConfirmation);
    }
  }

  private notifyDisambiguationChange() {
    for (const l of this.listeners) {
      l.onDisambiguationChange?.(this.pendingDisambiguation);
    }
  }
}

export const whatsappService = new WhatsAppService();