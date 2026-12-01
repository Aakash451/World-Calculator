import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, ExternalLink, MessageCircle } from 'lucide-react';
import {
  buildWhatsappChatLink,
  buildWhatsappMessageTemplate,
  formatWhatsappMarkdown,
  generateStylishTextVariants,
  normalizeWhatsappPhone,
  validateWhatsappGroupInviteUrl,
  WHATSAPP_COUNTRY_CODES,
} from '../../core/phase2/whatsappHelpers';

export const WhatsappToolsWorkbench: React.FC<{ preset?: string }> = ({ preset }) => {
  const [dial, setDial] = useState('91');
  const [phone, setPhone] = useState('9876543210');
  const [message, setMessage] = useState('Hello! I have a quick inquiry.');
  const [groupUrl, setGroupUrl] = useState('https://chat.whatsapp.com/AbCdEfGhIjKlMnOpQrStUv');
  const [scenario, setScenario] = useState<'order' | 'appointment' | 'support' | 'invoice' | 'welcome'>('order');
  const [qrPng, setQrPng] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

  const norm = useMemo(() => normalizeWhatsappPhone(dial, phone), [dial, phone]);
  const chatUrl = useMemo(() => buildWhatsappChatLink(norm.e164Digits, message), [norm.e164Digits, message]);
  const groupCheck = useMemo(() => validateWhatsappGroupInviteUrl(groupUrl), [groupUrl]);
  const stylishVariants = useMemo(() => generateStylishTextVariants(message), [message]);
  const templateSample = useMemo(
    () => buildWhatsappMessageTemplate(scenario, 'Customer', 'World Calculator Store', '#WC-2026'),
    [scenario]
  );

  useEffect(() => {
    if (!chatUrl) {
      setQrPng('');
      return;
    }
    QRCode.toDataURL(chatUrl, { width: 220, margin: 2, color: { dark: '#232428', light: '#FFFFFF' } })
      .then(setQrPng)
      .catch(() => setQrPng(''));
  }, [chatUrl]);

  const copyVal = async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1500);
    } catch {}
  };

  return (
    <div className="mt-5 rounded-2xl border border-[#B8D7EE] dark:border-zinc-700 bg-[#FFFFFF] dark:bg-zinc-900 p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAF5FA] dark:border-zinc-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#EAF5FA] flex items-center justify-center">
            <MessageCircle className="w-4 h-4 text-[#4C95D5]" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#38678B] dark:text-white">
              Live WhatsApp Link, QR &amp; Text Studio
            </h3>
            <p className="text-xs text-[#38678B]/80 dark:text-zinc-400">
              Official https://wa.me/ click-to-chat builder, scannable QR, and clean text styler.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-5">
          <label className="block text-xs font-semibold text-[#38678B] dark:text-zinc-300 mb-1">
            Country Code
          </label>
          <select
            value={dial}
            onChange={(e) => setDial(e.target.value)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-[#B8D7EE] bg-[#EAF5FA]/60 dark:bg-zinc-950 text-xs font-semibold text-[#38678B] dark:text-zinc-100"
          >
            {WHATSAPP_COUNTRY_CODES.map((c) => (
              <option key={c.iso} value={c.dial}>
                +{c.dial} — {c.country} ({c.exampleLength})
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-7">
          <label className="block text-xs font-semibold text-[#38678B] dark:text-zinc-300 mb-1">
            Phone Number ({norm.valid ? norm.formattedDisplay : norm.error})
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-[#B8D7EE] bg-[#FFFFFF] dark:bg-zinc-950 font-mono text-sm text-[#232428] dark:text-white"
          />
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
          <label className="text-xs font-semibold text-[#38678B] dark:text-zinc-300">
            Message / Status Copy
          </label>
          <div className="flex flex-wrap gap-1.5">
            {(['bold', 'italic', 'strikethrough', 'status-clean'] as const).map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => setMessage((m) => formatWhatsappMarkdown(m, style))}
                className="px-2 py-1 rounded border border-[#B8D7EE] bg-[#EAF5FA] hover:bg-[#d7ebf6] text-[11px] font-semibold text-[#38678B]"
              >
                {style}
              </button>
            ))}
          </div>
        </div>
        <textarea
          rows={2}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full p-3 rounded-lg border border-[#B8D7EE] bg-[#FFFFFF] dark:bg-zinc-950 text-sm text-[#232428] dark:text-white"
        />
      </div>

      {norm.valid && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 rounded-xl border border-[#B8D7EE] bg-[#EAF5FA]/60 dark:bg-zinc-950 p-4 items-center">
          <div className="md:col-span-8 space-y-2">
            <div className="text-xs font-bold text-[#38678B] dark:text-sky-300">Official wa.me Link</div>
            <div className="font-mono text-xs break-all p-2.5 rounded-lg bg-[#FFFFFF] dark:bg-zinc-900 border border-[#B8D7EE] text-[#232428] dark:text-zinc-100">
              {chatUrl}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => copyVal('link', chatUrl)}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#4C95D5] hover:bg-[#38678B] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                {copiedKey === 'link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'link' ? 'Copied Link' : 'Copy Link'}</span>
              </button>
              <a
                href={chatUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#4C95D5] bg-[#FFFFFF] text-[#38678B] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#EAF5FA]"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Test Open WhatsApp</span>
              </a>
              {qrPng && (
                <a
                  href={qrPng}
                  download={`whatsapp-${norm.e164Digits}.png`}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#F5B82E] bg-[#FFF8E6] text-[#232428] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-[#F5B82E]" />
                  <span>Save QR PNG</span>
                </a>
              )}
            </div>
          </div>
          {qrPng && (
            <div className="md:col-span-4 flex justify-center">
              <img src={qrPng} alt="WhatsApp Click-to-Chat QR" className="w-36 h-36 rounded-lg border border-[#B8D7EE] bg-white p-1.5" />
            </div>
          )}
        </div>
      )}

      {/* Stylish Unicode + Group Validator + Templates */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[#B8D7EE] p-3.5 space-y-2">
          <div className="text-xs font-bold text-[#38678B] dark:text-white">Unicode Stylish Text Variants</div>
          {stylishVariants.slice(0, 3).map((v) => (
            <div key={v.label} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#EAF5FA]/50 text-xs">
              <span className="truncate text-[#232428] font-medium">{v.value}</span>
              <button
                type="button"
                onClick={() => copyVal(v.label, v.value)}
                className="px-2 py-1 rounded bg-[#FFFFFF] border border-[#B8D7EE] text-[#38678B] font-semibold shrink-0"
              >
                {copiedKey === v.label ? 'Copied' : 'Copy'}
              </button>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-[#B8D7EE] p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#38678B] dark:text-white">
              {preset === 'whatsapp-group-invite-formatter' ? 'Group Invite URL Checker' : 'Quick Business Template'}
            </span>
            <select
              value={scenario}
              onChange={(e) => setScenario(e.target.value as typeof scenario)}
              className="text-xs px-2 py-1 rounded border border-[#B8D7EE] bg-[#EAF5FA] text-[#38678B]"
            >
              <option value="order">Order Confirmation</option>
              <option value="appointment">Appointment</option>
              <option value="support">Support Reply</option>
              <option value="invoice">Invoice Receipt</option>
              <option value="welcome">Welcome Note</option>
            </select>
          </div>
          {preset === 'whatsapp-group-invite-formatter' ? (
            <div className="space-y-1.5">
              <input
                type="url"
                value={groupUrl}
                onChange={(e) => setGroupUrl(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded border border-[#B8D7EE] font-mono text-xs text-[#232428]"
              />
              <div className={`text-xs font-medium ${groupCheck.valid ? 'text-emerald-700' : 'text-rose-700'}`}>
                {groupCheck.note}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <pre className="whitespace-pre-wrap font-mono text-xs bg-[#EAF5FA]/50 p-2.5 rounded-lg text-[#232428]">
                {templateSample}
              </pre>
              <button
                type="button"
                onClick={() => setMessage(templateSample)}
                className="px-3 py-1 rounded-lg bg-[#4C95D5] text-white text-xs font-semibold"
              >
                Load Into Chat Link
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
