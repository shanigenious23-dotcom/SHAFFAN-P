import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import { WhatsAppContact, WhatsAppMessage, WhatsAppIntentResult } from '../types';

export const whatsappRouter = Router();
export const ROUTER_BUILD = 'whatsapp-router r5 (Urdu errors, real send)';

// Contact + message store (starts empty; real data is saved to data/whatsapp.json so it survives restarts)
const DATA_FILE = path.join(process.cwd(), 'data', 'whatsapp.json');
let contacts: WhatsAppContact[] = [];
let messages: WhatsAppMessage[] = [];

try {
  if (fs.existsSync(DATA_FILE)) {
    const saved = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    contacts = saved.contacts || [];
    messages = saved.messages || [];
  }
} catch (e) {
  console.warn('[WhatsApp] Could not load saved data:', (e as Error).message);
}

function persist() {
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify({ contacts, messages: messages.slice(0, 300) }, null, 2));
  } catch (e) {
    console.warn('[WhatsApp] Could not save data:', (e as Error).message);
  }
}

// Realtime listeners (Server-Sent Events)
const sseClients = new Set<Response>();

// External callback for WebSocket relay
let wsBroadcaster: ((event: any) => void) | null = null;

export function setWhatsAppWsBroadcaster(broadcaster: (event: any) => void) {
  wsBroadcaster = broadcaster;
}

export function broadcastWhatsAppEvent(event: any) {
  // 1. Broadcast to SSE clients
  const payload = `data: ${JSON.stringify(event)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch (e) {
      sseClients.delete(client);
    }
  }

  // 2. Broadcast via WebSocket if registered
  if (wsBroadcaster) {
    try {
      wsBroadcaster(event);
    } catch (e) {
      console.warn('[WhatsApp WS] Broadcast error:', e);
    }
  }
}


// Translate any incoming message into natural Urdu script so VERTEXA reads it aloud in Urdu.
export async function buildUrduReadAloud(senderName: string, text: string): Promise<string> {
  const fallback = `${senderName} کا پیغام: ${text}`;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || /[\u0600-\u06FF]/.test(text)) return fallback; // already Urdu script
  try {
    const ai = new GoogleGenAI({ apiKey });
    const r = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: `Translate this WhatsApp message (English or Roman Urdu) into natural, polite Pakistani Urdu written in Urdu script. Return ONLY the Urdu text, nothing else.\n\nMessage: "${text}"`,
    });
    const urdu = (r.text || '').trim();
    return urdu ? `${senderName} کا پیغام: ${urdu}` : fallback;
  } catch (e) {
    console.warn('[WhatsApp] Urdu translation failed, using original text:', (e as Error).message);
    return fallback;
  }
}

// Language detector helper
export function detectMessageLanguage(text: string): 'ur' | 'roman_ur' | 'en' {
  // Arabic / Urdu script
  if (/[\u0600-\u06FF]/.test(text)) {
    return 'ur';
  }

  // Roman Urdu typical particles & words
  const romanUrduWords = /\b(kya|hai|hain|karo|kardo|bhejo|kal|aaj|main|hum|aap|tum|theek|baje|milte|bolo|parho|naye|kaun|shukriya|salaam|assalam|waleikum|acha|nahi|haan|bhai|janab|shaffan|kaam|aa|raha|rahi|hoon)\b/i;
  if (romanUrduWords.test(text)) {
    return 'roman_ur';
  }

  return 'en';
}

// Fuzzy contact name matching helper
export function fuzzyMatchContacts(spokenName: string, contactList: WhatsAppContact[]): WhatsAppContact[] {
  const query = spokenName.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!query) return [];

  // 1. Exact match
  const exact = contactList.filter((c) => c.name.toLowerCase() === spokenName.toLowerCase());
  if (exact.length > 0) return exact;

  // 2. Normalized substring match (handles Ahmed/Ahmad/Ahmd)
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/aa/g, 'a')
      .replace(/ee/g, 'i')
      .replace(/oo/g, 'u')
      .replace(/[aeiou]/g, '')
      .replace(/[^a-z0-9]/g, '');

  const queryConsonants = norm(query);

  const matched = contactList.filter((c) => {
    const nameLower = c.name.toLowerCase();
    const parts = nameLower.split(/\s+/);

    // Checks if any part starts with query
    if (parts.some((p) => p.startsWith(query) || query.startsWith(p))) return true;

    // Checks consonant skeleton match (e.g. ahmed/ahmad -> hmd)
    const nameConsonants = norm(c.name);
    if (queryConsonants && (nameConsonants.includes(queryConsonants) || queryConsonants.includes(nameConsonants))) {
      return true;
    }

    return false;
  });

  return matched;
}

// ----------------------------------------------------
// WhatsApp Business Cloud API Webhook Endpoints
// ----------------------------------------------------

// 1. GET /webhook - Verification endpoint for Meta
whatsappRouter.get('/webhook', (req: Request, res: Response) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  const expectedToken = process.env.VERIFY_TOKEN || 'vertexa_whatsapp_token';

  console.log(`[WhatsApp Webhook] Verification request - mode: ${mode}, token: ${token}`);

  if (mode === 'subscribe' && token === expectedToken) {
    console.log('[WhatsApp Webhook] Verification successful!');
    return res.status(200).send(challenge);
  } else {
    console.warn('[WhatsApp Webhook] Verification failed. Token mismatch.');
    return res.sendStatus(403);
  }
});

// 2. POST /webhook - Ingestion endpoint for incoming messages
whatsappRouter.post('/webhook', async (req: Request, res: Response) => {
  try {
    const body = req.body;
    console.log('[WhatsApp Webhook] Incoming event received:', JSON.stringify(body, null, 2));

    // Fast response required by Meta (200 OK)
    res.sendStatus(200);

    // Check if WhatsApp Business payload
    if (body.object === 'whatsapp_business_account' || body.entry) {
      for (const entry of body.entry || []) {
        for (const change of entry.changes || []) {
          const value = change.value;
          if (value?.messages) {
            for (const msg of value.messages) {
              if (msg.type === 'text' && msg.text?.body) {
                const senderPhone = msg.from || 'unknown';
                const messageText = msg.text.body;
                const contactProfile = value.contacts?.find((c: any) => c.wa_id === senderPhone)?.profile?.name;

                // Match or create contact
                let contact = contacts.find((c) => c.phoneNumber.replace(/[^0-9]/g, '') === senderPhone.replace(/[^0-9]/g, ''));
                if (!contact) {
                  contact = {
                    id: `c_${Date.now()}`,
                    name: contactProfile || `Contact ${senderPhone.slice(-4)}`,
                    phoneNumber: senderPhone.startsWith('+') ? senderPhone : `+${senderPhone}`,
                    unreadCount: 1,
                    lastMessage: messageText,
                    lastTimestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  };
                  contacts.unshift(contact);
                } else {
                  contact.unreadCount = (contact.unreadCount || 0) + 1;
                  contact.lastMessage = messageText;
                  contact.lastTimestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                }

                const lang = detectMessageLanguage(messageText);

                const newMsg: WhatsAppMessage = {
                  id: msg.id || `msg_${Date.now()}`,
                  senderName: contact.name,
                  senderPhone: contact.phoneNumber,
                  recipientPhone: 'self',
                  recipientName: 'Operator',
                  messageText,
                  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  direction: 'incoming',
                  status: 'unread',
                  language: lang,
                };

                messages.unshift(newMsg);
                persist();

                const readAloudText = await buildUrduReadAloud(contact.name, messageText);

                broadcastWhatsAppEvent({
                  type: 'WHATSAPP_INCOMING',
                  message: newMsg,
                  contact,
                  readAloudText,
                  language: lang,
                });
              }
            }
          }
        }
      }
    }
  } catch (err: any) {
    console.error('[WhatsApp Webhook] Ingestion error:', err);
  }
});

// 4. POST /api/whatsapp/send - Send WhatsApp message via WhatsApp Cloud API
whatsappRouter.post('/api/whatsapp/send', async (req: Request, res: Response) => {
  try {
    const { contactName, phoneNumber, messageText } = req.body;

    if (!messageText || (!phoneNumber && !contactName)) {
      return res.status(400).json({ error: 'Recipient and messageText are required' });
    }

    let targetPhone = phoneNumber;
    let targetName = contactName || 'Contact';

    // "him / her / usko / last sender" -> whoever messaged last
    const pronoun = /^\s*(him|her|them|he|she|usko|usay|use|unko|unhe|unhain|woh|last[_ ]?sender|last|reply|sender|اسے|اس کو|انہیں|ان کو)\s*$/i;
    if (!targetPhone && (!contactName || pronoun.test(contactName))) {
      const last = messages.find((m) => m.direction === 'incoming');
      if (!last) {
        return res.status(400).json({ error: 'کوئی پچھلا پیغام نہیں ملا، براہ کرم نام یا نمبر بتائیں۔' });
      }
      targetPhone = last.senderPhone;
      targetName = last.senderName;
    }

    if (!targetPhone && contactName) {
      const raw = String(contactName);
      const digits = raw.replace(/[^0-9]/g, '');
      if (digits.length >= 10 && /^[+0-9\s\-()]+$/.test(raw)) {
        targetPhone = digits; // spoken / typed phone number
      } else {
        const matches = fuzzyMatchContacts(raw, contacts);
        if (matches.length === 1) {
          targetPhone = matches[0].phoneNumber;
          targetName = matches[0].name;
        } else if (matches.length > 1) {
          return res.status(409).json({ error: `کون سا ${raw}؟ ${matches.map((m) => m.name).join(' یا ')}` });
        }
      }
    }

    if (!targetPhone) {
      return res.status(404).json({ error: `${contactName} کا نمبر نہیں ملا۔ براہ کرم رابطہ شامل کریں یا نمبر بتائیں۔` });
    }

    const cleanPhone = String(targetPhone).replace(/[^0-9]/g, '');
    const token = process.env.WHATSAPP_TOKEN;
    const phoneNumberId = process.env.PHONE_NUMBER_ID;

    if (!token || !phoneNumberId) {
      return res.status(503).json({ error: 'واٹس ایپ سیٹ اپ نہیں ہے۔ WHATSAPP_TOKEN اور PHONE_NUMBER_ID .env میں شامل کریں۔' });
    }

    let apiResult: any = null;
    const isRealApiCall = true;
    try {
      const response = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: cleanPhone,
          type: 'text',
          text: { preview_url: false, body: messageText },
        }),
      });
      apiResult = await response.json();
      if (!response.ok) {
        console.warn('[WhatsApp Cloud API] Meta API error:', response.status, apiResult);
        return res.status(502).json({
          error: `واٹس ایپ نے پیغام قبول نہیں کیا: ${apiResult?.error?.message || response.status}`,
          apiResult,
        });
      }
    } catch (err: any) {
      console.warn('[WhatsApp Cloud API] Network error:', err.message);
      return res.status(502).json({ error: 'واٹس ایپ سرور سے رابطہ نہیں ہو سکا۔' });
    }

    const lang = detectMessageLanguage(messageText);

    // Save to message history
    const sentMsg: WhatsAppMessage = {
      id: apiResult?.messages?.[0]?.id || `out_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      senderName: 'Operator',
      senderPhone: 'self',
      recipientPhone: targetPhone,
      recipientName: targetName,
      messageText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      direction: 'outgoing',
      status: 'sent',
      language: lang,
    };

    messages.unshift(sentMsg);
    if (!contacts.some((c) => c.phoneNumber.replace(/[^0-9]/g, '') === cleanPhone)) {
      contacts.unshift({ id: `c_${Date.now()}`, name: targetName, phoneNumber: `+${cleanPhone}`, unreadCount: 0, lastMessage: '', lastTimestamp: '' } as WhatsAppContact);
    }

    // Update contact's last message
    const existingContact = contacts.find((c) => c.phoneNumber === targetPhone || c.name.toLowerCase() === targetName.toLowerCase());
    if (existingContact) {
      existingContact.lastMessage = `You: ${messageText}`;
      existingContact.lastTimestamp = sentMsg.timestamp;
    }

    persist();
    broadcastWhatsAppEvent({
      type: 'WHATSAPP_OUTGOING',
      message: sentMsg,
      contact: existingContact,
    });

    return res.json({
      success: true,
      message: sentMsg,
      isRealApiCall,
      apiResult,
    });
  } catch (error: any) {
    console.error('[WhatsApp Send] Error:', error);
    return res.status(500).json({ error: error.message || 'Send message failed' });
  }
});

// 5. POST /api/whatsapp/parse-intent - Understand Urdu/Roman Urdu intent with Gemini
whatsappRouter.post('/api/whatsapp/parse-intent', async (req: Request, res: Response) => {
  try {
    const {
      command,
      pendingConfirmation,
      pendingMessage,
      lastSpokenContact,
      recentMessages = [],
    } = req.body;

    if (!command) {
      return res.status(400).json({ error: 'Command text is required' });
    }

    const trimmed = command.trim();
    const lower = trimmed.toLowerCase();

    // 1. Fast confirmation check if waiting for confirmation ("haan / yes / bhej do" vs "nahi / cancel")
    if (pendingConfirmation) {
      const isYes =
        /\b(haan|yes|bhej\s*do|bhejo|jee|kardo|bilkul|theek|sahi|ok|okay|send|bhejdein)\b/i.test(lower) ||
        /[\u0600-\u06FF]/.test(trimmed) && /(ہاں|بھیج|ٹھیک|جی)/.test(trimmed);

      const isNo =
        /\b(nahi|cancel|mat\s*bhejo|na\s*bhejo|ruk|stop|no|nope|rehne\s*do|cancel\s*kardo)\b/i.test(lower) ||
        /[\u0600-\u06FF]/.test(trimmed) && /(نہیں|کینسل|مت)/.test(trimmed);

      if (isYes) {
        return res.json({
          intent: 'confirm_send',
          message_text: pendingMessage?.messageText || '',
          contact: pendingMessage?.contactName || '',
          speech_prompt: 'Message bhej raha hoon.',
        });
      }

      if (isNo) {
        return res.json({
          intent: 'cancel_send',
          speech_prompt: 'Message cancel kar diya gaya.',
        });
      }
    }

    // 2. Fast check for "read last message" / "pichla message dobara parho"
    if (
      lower.includes('pichla message') ||
      lower.includes('dobara parho') ||
      lower.includes('read last') ||
      lower.includes('repeat last') ||
      lower.includes('aakhri message') ||
      lower.includes('dobara sunao')
    ) {
      const lastIncoming = messages.find((m) => m.direction === 'incoming');
      if (lastIncoming) {
        return res.json({
          intent: 'read_last_message',
          message_text: lastIncoming.messageText,
          contact: lastIncoming.senderName,
          language: lastIncoming.language,
          speech_prompt: await buildUrduReadAloud(lastIncoming.senderName, lastIncoming.messageText),
        });
      } else {
        return res.json({
          intent: 'read_last_message',
          speech_prompt: 'کوئی نیا پیغام موجود نہیں ہے۔',
        });
      }
    }

    // 3. Fast check for "read all unread messages" / "kaun kaun se naye messages hain?"
    if (
      lower.includes('kaun kaun se') ||
      lower.includes('naye messages') ||
      lower.includes('unread messages') ||
      lower.includes('new messages') ||
      lower.includes('kon kon se') ||
      lower.includes('kitne messages')
    ) {
      const unreadList = messages.filter((m) => m.direction === 'incoming' && m.status === 'unread');
      if (unreadList.length === 0) {
        return res.json({
          intent: 'read_unread_messages',
          speech_prompt: 'آپ کے پاس کوئی نیا پیغام نہیں ہے۔',
          messages: [],
        });
      }

      const summaryText = (
        await Promise.all(unreadList.map((m) => buildUrduReadAloud(m.senderName, m.messageText)))
      ).join('۔ اور ');

      return res.json({
        intent: 'read_unread_messages',
        speech_prompt: `آپ کے ${unreadList.length} نئے پیغامات ہیں۔ ${summaryText}`,
        messages: unreadList,
      });
    }

    // 4. Use Gemini to parse intent, extract contact, and expand reply if needed
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      // Local fallback parser
      return handleLocalIntentFallback(trimmed, contacts, messages);
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const contactListStr = contacts.map((c) => `${c.name} (${c.phoneNumber})`).join(', ');
    const lastIncoming = messages.find((m) => m.direction === 'incoming');
    const lastIncomingContext = lastIncoming
      ? `Last received WhatsApp message: From "${lastIncoming.senderName}" (${lastIncoming.senderPhone}): "${lastIncoming.messageText}"`
      : 'No previous incoming messages';

    const prompt = `You are a WhatsApp voice command intent parser for an Urdu/Roman Urdu assistant.
Available contacts: [${contactListStr}].
${lastIncomingContext}.

User Spoken Command: "${trimmed}"

Analyze the intent and return a JSON object with this exact schema:
{
  "intent": "send_message" | "reply_message" | "read_last_message" | "read_unread_messages" | "confirm_send" | "cancel_send" | "unknown",
  "contact": string (the recipient contact name matched from available contacts or extracted from command, or empty),
  "message_text": string (the exact message user wants to send),
  "expanded_reply": string (if intent is reply_message, expand user's short instruction into a polite, natural message in the SAME Urdu / Roman Urdu / English tone as the conversation, but keep meaning exact and NEVER add facts user didn't say. Otherwise equal to message_text),
  "language": "ur" | "roman_ur" | "en",
  "error": string or null
}

RULES:
1. Examples:
   - "Ahmed ko message kardo ke main late aa raha hoon" -> intent: "send_message", contact: "Ahmed", message_text: "Main late aa raha hoon"
   - "Is message ka reply kardo ke theek hai" -> intent: "reply_message", contact: "${lastIncoming?.senderName || 'Ahmed'}", message_text: "Theek hai", expanded_reply: "Theek hai, shukriya."
   - "Sara ko bolo ke kal milte hain" -> intent: "send_message", contact: "Sara", message_text: "kal milte hain"
   - "Pichla message dobara parho" -> intent: "read_last_message"
   - "Kaun kaun se naye messages hain?" -> intent: "read_unread_messages"
2. Reply writing: When user says "reply kardo" with a short instruction, expand it politely in the SAME language and tone. Never add facts user didn't say.
3. Return ONLY pure JSON.`;

    let parsed: any = null;
    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Model timeout after 4500ms')), 4500)
      );

      const generatePromise = ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      });

      const response: any = await Promise.race([generatePromise, timeoutPromise]);
      const jsonText = response.text?.trim() || '{}';
      parsed = JSON.parse(jsonText);
    } catch (modelErr: any) {
      console.warn('[WhatsApp] Gemini model notice, seamlessly using intelligent fallback:', modelErr?.message || modelErr);
      return res.json(handleLocalIntentFallback(trimmed, contacts, messages));
    }

    if (!parsed || !parsed.intent) {
      return res.json(handleLocalIntentFallback(trimmed, contacts, messages));
    }

    // Post-process contact matching with fuzzy matching
    let finalContactName = parsed.contact || '';
    if (parsed.intent === 'reply_message' && !finalContactName && lastIncoming) {
      finalContactName = lastIncoming.senderName;
    }

    if (parsed.intent === 'send_message' || parsed.intent === 'reply_message') {
      const matchedContacts = fuzzyMatchContacts(finalContactName, contacts);

      if (matchedContacts.length === 0 && finalContactName) {
        return res.json({
          intent: parsed.intent,
          contact: finalContactName,
          error: 'contact_not_found',
          speech_prompt: 'Contact nahi mila.',
        });
      }

      if (matchedContacts.length > 1) {
        // Disambiguation needed: "Konsy wala Ahmed? Ahmed Ali ya Ahmed Khan?"
        const optionsStr = matchedContacts.map((c) => c.name).join(' ya ');
        return res.json({
          intent: 'disambiguate_contact',
          disambiguation_needed: true,
          matching_contacts: matchedContacts,
          contact: finalContactName,
          pending_message: parsed.expanded_reply || parsed.message_text,
          speech_prompt: `Konsy wala ${finalContactName}? ${optionsStr}?`,
        });
      }

      const singleContact = matchedContacts[0] || contacts.find((c) => c.name.toLowerCase() === finalContactName.toLowerCase());
      const recipientName = singleContact ? singleContact.name : finalContactName;
      const finalMsgText = parsed.expanded_reply || parsed.message_text;

      // Confirmation readback prompt: "[Contact] ko bhej raha hoon: '[Message]'. Bhej doon?"
      const confirmationSpeech = `${recipientName} ko bhej raha hoon: '${finalMsgText}'. Bhej doon?`;

      return res.json({
        intent: parsed.intent,
        contact: recipientName,
        phoneNumber: singleContact?.phoneNumber,
        message_text: finalMsgText,
        language: parsed.language || detectMessageLanguage(finalMsgText),
        speech_prompt: confirmationSpeech,
        requires_confirmation: true,
      });
    }

    return res.json(parsed);
  } catch (err: any) {
    console.error('[WhatsApp Intent Parse] Error:', err);
    return res.status(500).json({ error: err.message || 'Intent parsing failed' });
  }
});

// Fallback rule-based parser when Gemini API is offline
function handleLocalIntentFallback(trimmed: string, contactList: WhatsAppContact[], messageList: WhatsAppMessage[]) {
  const lower = trimmed.toLowerCase();
  const lastIncoming = messageList.find((m) => m.direction === 'incoming');

  // Check for reply
  if (lower.includes('reply kardo') || lower.includes('reply karo') || lower.includes('is message ka reply')) {
    let msgText = trimmed
      .replace(/.*?(reply kardo|reply karo|is message ka reply kardo)\s*(ke|k\s*)?/i, '')
      .trim();
    if (!msgText) msgText = 'Theek hai, shukriya.';

    const targetContact = lastIncoming ? lastIncoming.senderName : 'Ahmed Ali';
    const targetPhone = lastIncoming ? lastIncoming.senderPhone : '+923001234567';

    return {
      intent: 'reply_message',
      contact: targetContact,
      phoneNumber: targetPhone,
      message_text: msgText,
      language: detectMessageLanguage(msgText),
      speech_prompt: `${targetContact} ko bhej raha hoon: '${msgText}'. Bhej doon?`,
      requires_confirmation: true,
    };
  }

  // Check for send message
  // Example: "Ahmed ko message kardo ke main late aa raha hoon"
  const sendMatch = trimmed.match(/(.+?)\s+ko\s+(message|msg|bolo)\s*(kardo|karo|bhejo)?\s*(ke|k\s*)?\s*(.+)/i);
  if (sendMatch) {
    const rawContact = sendMatch[1].trim();
    const msgBody = sendMatch[5].trim();

    const matched = fuzzyMatchContacts(rawContact, contactList);
    if (matched.length === 0) {
      return {
        intent: 'send_message',
        error: 'contact_not_found',
        speech_prompt: 'Contact nahi mila.',
      };
    }
    if (matched.length > 1) {
      const options = matched.map((c) => c.name).join(' ya ');
      return {
        intent: 'disambiguate_contact',
        disambiguation_needed: true,
        matching_contacts: matched,
        pending_message: msgBody,
        speech_prompt: `Konsy wala ${rawContact}? ${options}?`,
      };
    }

    const c = matched[0];
    return {
      intent: 'send_message',
      contact: c.name,
      phoneNumber: c.phoneNumber,
      message_text: msgBody,
      language: detectMessageLanguage(msgBody),
      speech_prompt: `${c.name} ko bhej raha hoon: '${msgBody}'. Bhej doon?`,
      requires_confirmation: true,
    };
  }

  return {
    intent: 'unknown',
    speech_prompt: 'Samajh nahi aaya, barah e karam dobara boliye.',
  };
}

// 6. GET /api/whatsapp/contacts & POST /api/whatsapp/contacts
whatsappRouter.get('/api/whatsapp/contacts', (req: Request, res: Response) => {
  return res.json({ contacts });
});

whatsappRouter.post('/api/whatsapp/contacts', (req: Request, res: Response) => {
  const { name, phoneNumber, avatar } = req.body;
  if (!name || !phoneNumber) {
    return res.status(400).json({ error: 'Name and phoneNumber are required' });
  }
  const newContact: WhatsAppContact = {
    id: `c_${Date.now()}`,
    name,
    phoneNumber,
    avatar: avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
    unreadCount: 0,
  };
  contacts.unshift(newContact);
  persist();
  return res.json({ success: true, contact: newContact });
});

// 7. GET /api/whatsapp/messages
whatsappRouter.get('/api/whatsapp/messages', (req: Request, res: Response) => {
  return res.json({
    messages,
    unreadCount: messages.filter((m) => m.direction === 'incoming' && m.status === 'unread').length,
  });
});

// 8. POST /api/whatsapp/mark-read
whatsappRouter.post('/api/whatsapp/mark-read', (req: Request, res: Response) => {
  const { contactName, phoneNumber, messageId } = req.body;

  if (messageId) {
    const msg = messages.find((m) => m.id === messageId);
    if (msg) msg.status = 'read';
  } else if (contactName || phoneNumber) {
    for (const msg of messages) {
      if (
        (contactName && msg.senderName.toLowerCase() === contactName.toLowerCase()) ||
        (phoneNumber && msg.senderPhone === phoneNumber)
      ) {
        msg.status = 'read';
      }
    }
    const c = contacts.find(
      (cnt) =>
        (contactName && cnt.name.toLowerCase() === contactName.toLowerCase()) ||
        (phoneNumber && cnt.phoneNumber === phoneNumber)
    );
    if (c) c.unreadCount = 0;
  }

  persist();
  return res.json({ success: true });
});

// 9. GET /api/whatsapp/events - Server-Sent Events stream for incoming messages
whatsappRouter.get('/api/whatsapp/events', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  sseClients.add(res);

  // Send initial ping
  res.write(`data: ${JSON.stringify({ type: 'CONNECTED', timestamp: Date.now() })}\n\n`);

  req.on('close', () => {
    sseClients.delete(res);
  });
});