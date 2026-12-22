import React, { useState } from 'react';
import { WhatsAppContact, WhatsAppMessage, WhatsAppVoiceStatus } from '../types';
import { whatsappService } from '../services/whatsappService';
import { voiceService } from '../services/voiceService';
import { WhatsAppIcon } from './BrandIcons';
import {
  Volume2,
  Send,
  CheckCircle2,
  XCircle,
  Users,
  Plus,
  RefreshCw,
  Phone,
  Sparkles,
  MessageSquare,
  AlertCircle,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  Check,
  Radio,
} from 'lucide-react';

interface WhatsAppMessagesPanelProps {
  messages: WhatsAppMessage[];
  contacts: WhatsAppContact[];
  voiceStatus: WhatsAppVoiceStatus;
  pendingConfirmation: { contactName: string; phoneNumber?: string; messageText: string } | null;
  pendingDisambiguation: { contactName: string; contacts: WhatsAppContact[]; pendingText: string } | null;
  onSendMessageVoicePrompt: (prompt: string) => void;
}

export const WhatsAppMessagesPanel: React.FC<WhatsAppMessagesPanelProps> = ({
  messages,
  contacts,
  voiceStatus,
  pendingConfirmation,
  pendingDisambiguation,
  onSendMessageVoicePrompt,
}) => {
  const [activeTab, setActiveTab] = useState<'messages' | 'contacts' | 'webhook'>('messages');
  const [selectedContactPhone, setSelectedContactPhone] = useState<string | null>(null);
  const [quickInputText, setQuickInputText] = useState('');
  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [showAddContact, setShowAddContact] = useState(false);

  const unreadCount = messages.filter((m) => m.direction === 'incoming' && m.status === 'unread').length;

  // Filter messages by selected contact if selected
  const filteredMessages = selectedContactPhone
    ? messages.filter((m) => m.senderPhone === selectedContactPhone || m.recipientPhone === selectedContactPhone)
    : messages;

  const handleReadAloud = (msg: WhatsAppMessage) => {
    const textToSpeak = `${msg.senderName} کا پیغام: ${msg.messageText}`;
    voiceService.speak(textToSpeak);
  };

  const handleAddContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContactName.trim() || !newContactPhone.trim()) return;

    try {
      await fetch('/api/whatsapp/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newContactName.trim(),
          phoneNumber: newContactPhone.trim().startsWith('+') ? newContactPhone.trim() : `+${newContactPhone.trim()}`,
        }),
      });
      await whatsappService.fetchContacts();
      setNewContactName('');
      setNewContactPhone('');
      setShowAddContact(false);
    } catch (e) {}
  };

  return (
    <div className="flex flex-col h-full bg-slate-950/70 border border-emerald-900/50 rounded-xl overflow-hidden backdrop-blur-md shadow-[0_0_25px_rgba(16,185,129,0.08)]">
      {/* Panel Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-emerald-900/40 bg-slate-900/60">
        <div className="flex items-center gap-2.5">
          <div className="p-1 rounded bg-emerald-950/90 border border-emerald-700/60 text-[#25D366]">
            <WhatsAppIcon className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-mono font-bold tracking-wider text-emerald-300 uppercase">
                WHATSAPP BUSINESS CLOUD INBOX
              </h2>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold bg-emerald-500 text-slate-950 animate-pulse">
                  {unreadCount} NEW
                </span>
              )}
            </div>
            <p className="text-[10px] font-mono text-slate-400">
              Live Webhook & Voice Command Dispatch (ur-PK)
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center bg-slate-950 rounded-lg p-0.5 border border-emerald-950 text-[10px] font-mono">
          <button
            onClick={() => {
              setActiveTab('messages');
              setSelectedContactPhone(null);
            }}
            className={`px-2.5 py-1 rounded transition-colors ${
              activeTab === 'messages' && !selectedContactPhone
                ? 'bg-emerald-950 text-emerald-300 font-bold border border-emerald-800/60'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All Messages ({messages.length})
          </button>
          <button
            onClick={() => setActiveTab('contacts')}
            className={`px-2.5 py-1 rounded transition-colors ${
              activeTab === 'contacts'
                ? 'bg-emerald-950 text-emerald-300 font-bold border border-emerald-800/60'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Contacts ({contacts.length})
          </button>
          <button
            onClick={() => setActiveTab('webhook')}
            className={`px-2.5 py-1 rounded transition-colors ${
              activeTab === 'webhook'
                ? 'bg-emerald-950 text-emerald-300 font-bold border border-emerald-800/60'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Webhook / API
          </button>
        </div>
      </div>

      {/* Voice Status Indicator Bar */}
      <div className="px-4 py-1.5 bg-slate-900/90 border-b border-emerald-950 flex items-center justify-between text-[11px] font-mono">
        <div className="flex items-center gap-2">
          <span className="text-slate-400">VOICE STATUS:</span>
          {voiceStatus === 'listening' && (
            <span className="flex items-center gap-1.5 text-cyan-400 font-bold">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              LISTENING (ur-PK)
            </span>
          )}
          {voiceStatus === 'speaking' && (
            <span className="flex items-center gap-1.5 text-purple-400 font-bold">
              <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
              SPEAKING ALOUD (TTS)
            </span>
          )}
          {voiceStatus === 'sending' && (
            <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
              <RefreshCw className="w-3 h-3 animate-spin text-emerald-400" />
              SENDING VIA CLOUD API
            </span>
          )}
          {voiceStatus === 'waiting_confirmation' && (
            <span className="flex items-center gap-1.5 text-amber-400 font-bold animate-pulse">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              AWAITING CONFIRMATION ("HAAN" / "NAHI")
            </span>
          )}
          {voiceStatus === 'idle' && (
            <span className="text-slate-400 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              STANDBY // READY FOR VOICE COMMANDS
            </span>
          )}
        </div>

      </div>

      {/* Confirmation Before Sending Banner (CRITICAL USER REQUIREMENT) */}
      {pendingConfirmation && (
        <div className="bg-amber-950/90 border-b-2 border-amber-500 p-3.5 backdrop-blur-md animate-in fade-in z-20">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-amber-900/80 border border-amber-500/70 text-amber-300 animate-pulse">
                <AlertCircle className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <p className="font-mono text-xs text-amber-400 font-bold uppercase tracking-wider">
                  CONFIRMATION REQUIRED BEFORE SENDING // بھیجنے کی تصدیق
                </p>
                <div className="text-sm font-semibold text-white mt-0.5">
                  <span className="text-amber-300">{pendingConfirmation.contactName}</span> ko bhej raha hoon:{' '}
                  <span className="text-emerald-300 font-mono italic">"{pendingConfirmation.messageText}"</span>. Bhej doon?
                </div>
                <p className="text-[11px] text-amber-300/80 font-mono mt-0.5">
                  Voice command: Say <strong className="text-emerald-400">"haan"</strong> / <strong className="text-emerald-400">"yes"</strong> / <strong className="text-emerald-400">"bhej do"</strong> to send, or <strong className="text-rose-400">"nahi"</strong> / <strong className="text-rose-400">"cancel"</strong> to cancel.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={() => whatsappService.confirmPendingSend()}
                className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold font-mono text-xs flex items-center gap-1.5 shadow-[0_0_15px_rgba(16,185,129,0.4)] transition-all cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Haan (Bhej Do)</span>
              </button>
              <button
                onClick={() => whatsappService.cancelPendingSend()}
                className="px-3.5 py-2 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-700 text-rose-300 font-bold font-mono text-xs flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
                <span>Nahi (Cancel)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Disambiguation Banner ("Konsy wala Ahmed? Ahmed Ali ya Ahmed Khan?") */}
      {pendingDisambiguation && (
        <div className="bg-cyan-950/90 border-b-2 border-cyan-500 p-3.5 backdrop-blur-md animate-in fade-in z-20">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-cyan-900/80 border border-cyan-500 text-cyan-300 animate-pulse">
                <Users className="w-5 h-5 text-cyan-400" />
              </div>
              <div>
                <p className="font-mono text-xs text-cyan-400 font-bold uppercase tracking-wider">
                  MULTIPLE CONTACTS MATCHED // کونسے والا؟
                </p>
                <div className="text-sm font-semibold text-white mt-0.5">
                  Konsy wala <span className="text-cyan-300 font-bold">{pendingDisambiguation.contactName}</span>?
                </div>
                <p className="text-[11px] text-cyan-300/80 font-mono mt-0.5">
                  Speak the specific name or click below to select recipient:
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {pendingDisambiguation.contacts.map((c) => (
                <button
                  key={c.id}
                  onClick={() => whatsappService.selectDisambiguatedContact(c)}
                  className="px-3 py-1.5 rounded-lg bg-cyan-900 hover:bg-cyan-800 border border-cyan-600 text-cyan-100 font-mono text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-[0_0_10px_rgba(6,182,212,0.3)]"
                >
                  <span>{c.name}</span>
                  <span className="text-[10px] text-cyan-300 font-normal">({c.phoneNumber})</span>
                </button>
              ))}
              <button
                onClick={() => whatsappService.cancelPendingSend()}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-700 text-xs font-mono"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 scrollbar-thin scrollbar-thumb-emerald-900 scrollbar-track-slate-950">
        {/* TAB 1: Recent Messages Stream */}
        {activeTab === 'messages' && (
          <div className="space-y-2.5">
            {selectedContactPhone && (
              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-900/80 border border-emerald-900 text-xs font-mono">
                <span className="text-emerald-300">
                  Showing conversation with: <strong>{contacts.find((c) => c.phoneNumber === selectedContactPhone)?.name || selectedContactPhone}</strong>
                </span>
                <button
                  onClick={() => setSelectedContactPhone(null)}
                  className="text-[11px] text-slate-400 hover:text-slate-200 underline"
                >
                  Show all messages
                </button>
              </div>
            )}

            {filteredMessages.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 text-center text-slate-500 font-mono">
                <MessageSquare className="w-8 h-8 text-emerald-500/40 mb-2" />
                <p className="text-sm text-slate-300">No messages in thread yet.</p>
                <p className="text-xs text-slate-500 mt-1">
                  Say "Ahmed ko message kardo..." or trigger a test message above.
                </p>
              </div>
            ) : (
              filteredMessages.map((msg) => {
                const isIncoming = msg.direction === 'incoming';
                const isUrdu = msg.language === 'ur';

                return (
                  <div
                    key={msg.id}
                    className={`p-3 rounded-xl border transition-all ${
                      isIncoming
                        ? msg.status === 'unread'
                          ? 'bg-emerald-950/40 border-emerald-600/70 shadow-[0_0_15px_rgba(16,185,129,0.1)]'
                          : 'bg-slate-900/60 border-emerald-900/40'
                        : 'bg-slate-950/70 border-cyan-900/40'
                    }`}
                  >
                    {/* Header: Sender, Direction, Timestamp */}
                    <div className="flex items-center justify-between text-[11px] font-mono mb-1.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-bold flex items-center gap-1 ${
                            isIncoming ? 'text-emerald-400' : 'text-cyan-400'
                          }`}
                        >
                          {isIncoming ? (
                            <>
                              <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
                              <span>{msg.senderName}</span>
                            </>
                          ) : (
                            <>
                              <ArrowRight className="w-3 h-3 text-cyan-400" />
                              <span>To: {msg.recipientName || 'Contact'}</span>
                            </>
                          )}
                        </span>

                        <span className="text-slate-500 text-[10px]">
                          {isIncoming ? msg.senderPhone : msg.recipientPhone}
                        </span>

                        {isIncoming && msg.status === 'unread' && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-500 text-slate-950">
                            UNREAD
                          </span>
                        )}

                        <span className="px-1.5 py-0.2 rounded text-[9px] bg-slate-900 border border-slate-700 text-slate-400">
                          {msg.language === 'ur' ? 'URDU' : msg.language === 'roman_ur' ? 'ROMAN URDU' : 'EN'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-500">{msg.timestamp}</span>
                        {/* Status Checkmark */}
                        {!isIncoming && (
                          <span className="text-[10px] text-cyan-400 flex items-center gap-0.5" title="Delivered via Cloud API">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Sent</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Message Body */}
                    <div
                      className={`text-sm leading-relaxed p-2 rounded-lg ${
                        isIncoming ? 'bg-slate-950/60 text-slate-100' : 'bg-cyan-950/30 text-cyan-100'
                      } ${isUrdu ? 'font-urdu text-base text-right leading-relaxed' : ''}`}
                      dir={isUrdu ? 'rtl' : 'ltr'}
                    >
                      {msg.messageText}
                    </div>

                    {/* Bottom Actions */}
                    <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-slate-800/80 text-[10px] font-mono">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleReadAloud(msg)}
                          className="flex items-center gap-1 text-emerald-400 hover:text-emerald-300 py-0.5 px-1.5 rounded hover:bg-emerald-950/50 transition-colors"
                          title="Read aloud"
                        >
                          <Volume2 className="w-3 h-3" />
                          <span>Read Aloud (TTS)</span>
                        </button>

                        {isIncoming && msg.status === 'unread' && (
                          <button
                            onClick={() => whatsappService.markContactRead(msg.senderName, msg.senderPhone)}
                            className="text-slate-400 hover:text-slate-200 py-0.5 px-1.5 rounded hover:bg-slate-800"
                          >
                            Mark Read
                          </button>
                        )}
                      </div>

                      {isIncoming && (
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              onSendMessageVoicePrompt(`Is message ka reply kardo ke theek hai`);
                            }}
                            className="text-emerald-400 hover:text-emerald-300 hover:underline flex items-center gap-1"
                          >
                            <span>Voice Reply ("Theek hai")</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: Contacts List with WhatsApp Numbers */}
        {activeTab === 'contacts' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-slate-400">
                REGISTERED WHATSAPP CONTACTS ({contacts.length})
              </span>
              <button
                onClick={() => setShowAddContact(!showAddContact)}
                className="px-2.5 py-1 rounded-lg bg-emerald-950 hover:bg-emerald-900 border border-emerald-700/60 text-emerald-300 font-mono text-xs flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Contact</span>
              </button>
            </div>

            {showAddContact && (
              <form
                onSubmit={handleAddContactSubmit}
                className="p-3 rounded-lg bg-slate-900 border border-emerald-800/60 space-y-2 font-mono text-xs"
              >
                <div className="font-bold text-emerald-300 mb-1">New Contact Entry</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Name (e.g. Ahmed Ali, Sara)"
                    value={newContactName}
                    onChange={(e) => setNewContactName(e.target.value)}
                    className="p-2 rounded bg-slate-950 border border-slate-700 text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500"
                    required
                  />
                  <input
                    type="text"
                    placeholder="WhatsApp Number (e.g. +923001234567)"
                    value={newContactPhone}
                    onChange={(e) => setNewContactPhone(e.target.value)}
                    className="p-2 rounded bg-slate-950 border border-slate-700 text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500"
                    required
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAddContact(false)}
                    className="px-3 py-1 rounded text-slate-400 hover:text-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold"
                  >
                    Save Contact
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {contacts.map((contact) => (
                <div
                  key={contact.id}
                  className="p-3 rounded-xl bg-slate-900/60 border border-emerald-950 hover:border-emerald-700/60 transition-all flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src={contact.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80'}
                      alt={contact.name}
                      className="w-9 h-9 rounded-full object-cover border border-emerald-800/60"
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-mono font-bold text-xs text-slate-100">{contact.name}</h4>
                        {(contact.unreadCount || 0) > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full text-[9px] font-mono font-bold bg-emerald-500 text-slate-950">
                            {contact.unreadCount}
                          </span>
                        )}
                      </div>
                      <p className="font-mono text-[11px] text-emerald-400/90">{contact.phoneNumber}</p>
                      {contact.lastMessage && (
                        <p className="text-[10px] text-slate-500 truncate max-w-[170px] mt-0.5">
                          {contact.lastMessage}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1 text-[10px] font-mono">
                    <button
                      onClick={() => {
                        setSelectedContactPhone(contact.phoneNumber);
                        setActiveTab('messages');
                      }}
                      className="px-2 py-1 rounded bg-emerald-950/60 hover:bg-emerald-900/80 border border-emerald-800/40 text-emerald-300"
                    >
                      History
                    </button>
                    <button
                      onClick={() => {
                        onSendMessageVoicePrompt(`${contact.name} ko message kardo ke `);
                      }}
                      className="px-2 py-1 rounded bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800"
                    >
                      Voice Msg
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: Webhook & Cloud API Configuration */}
        {activeTab === 'webhook' && (
          <div className="space-y-3 font-mono text-xs">
            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-emerald-900/60 space-y-3">
              <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>WhatsApp Business Cloud API Webhook Endpoints</span>
              </div>
              <p className="text-slate-400 text-xs leading-relaxed">
                Configure your Meta Developer App with the webhook URL and token below. When a user sends a WhatsApp message to your business number, Meta delivers it here, VERTEXA pushes it in real time, and speaks it aloud in authentic Urdu / Roman Urdu!
              </p>

              <div className="space-y-2 pt-1">
                <div>
                  <span className="text-slate-400 text-[11px]">Webhook Callback URL (GET & POST):</span>
                  <div className="p-2 rounded bg-slate-950 border border-emerald-950 text-emerald-400 text-xs select-all mt-0.5">
                    {typeof window !== 'undefined' ? `${window.location.origin}/webhook` : '/webhook'}
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 text-[11px]">Verify Token (Configured in Meta Dashboard):</span>
                  <div className="p-2 rounded bg-slate-950 border border-emerald-950 text-emerald-400 text-xs select-all mt-0.5">
                    vertexa_whatsapp_token
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 text-[11px]">Required Environment Variables (.env):</span>
                  <div className="p-2.5 rounded bg-slate-950 border border-slate-800 text-slate-300 text-[11px] space-y-1">
                    <div>• <code>WHATSAPP_TOKEN</code>: System user permanent access token</div>
                    <div>• <code>PHONE_NUMBER_ID</code>: WhatsApp Business phone number ID</div>
                    <div>• <code>VERIFY_TOKEN</code>: Verification token (defaults to <code>vertexa_whatsapp_token</code>)</div>
                    <div>• <code>GEMINI_API_KEY</code>: API key for intent parsing and neural TTS</div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        )}
      </div>

      {/* Suggested Voice Directives Pills */}
      <div className="px-3 py-1.5 bg-slate-900/50 border-t border-emerald-950/60 overflow-x-auto whitespace-nowrap scrollbar-none flex items-center gap-2">
        <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-wider flex-shrink-0 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-emerald-400" />
          <span>SPOKEN COMMANDS:</span>
        </span>
        {[
          'Is message ka reply kardo ke theek hai',
          'Usko bolo ke main late aa raha hoon',
          'Pichla message dobara parho',
          'Kaun kaun se naye messages hain?',
        ].map((cmd, i) => (
          <button
            key={i}
            onClick={() => onSendMessageVoicePrompt(cmd)}
            className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 hover:text-emerald-100 border border-emerald-800/50 hover:border-emerald-600 transition-all flex-shrink-0"
          >
            "{cmd}"
          </button>
        ))}
      </div>
    </div>
  );
};