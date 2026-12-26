const NS = 'http://www.w3.org/2000/svg';

export function makeElement(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null && text !== '') node.textContent = String(text);
  return node;
}

function icon(name) {
  const paths = {
    sun: '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"></path>',
    moon: '<path d="M20.9 13A8.7 8.7 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"></path>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"></path><path d="M22 2 11 13"></path>',
    plus: '<path d="M12 5v14M5 12h14"></path>',
    mic: '<rect x="9" y="2" width="6" height="12" rx="3"></rect><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"></path>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"></rect><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"></path>',
    close: '<path d="m18 6-12 12M6 6l12 12"></path>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"></path><path d="M14 2v6h6M8 13h8M8 17h8"></path>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><path d="m21 15-5-5L5 21"></path>',
    retry: '<path d="M20 7v5h-5M4 17v-5h5"></path><path d="M5.5 9a7 7 0 0 1 11.6-2.6L20 12M4 12l2.9 5.6A7 7 0 0 0 18.5 15"></path>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><path d="m7 10 5 5 5-5M12 15V3"></path>',
    arrowDown: '<path d="M12 5v14m-7-7 7 7 7-7"></path>',
    zoom: '<circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4M11 8v6m-3-3h6"></path>',
  };
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '20');
  svg.setAttribute('height', '20');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = paths[name] ?? paths.file;
  return svg;
}

export function iconButton(name, label, className = '', action = '') {
  const button = makeElement('button', `icon-button ${className}`.trim());
  button.type = 'button';
  button.setAttribute('aria-label', label);
  button.title = label;
  if (action) button.dataset.action = action;
  button.append(icon(name));
  return button;
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatTime(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(d);
}

// The owner's reply language; "auto" follows the language they type in.
export const LANGUAGE_CHOICES = [
  ['auto', 'Auto language'], ['English', 'English'], ['Telugu', 'Telugu'], ['Hindi', 'Hindi'],
  ['Tamil', 'Tamil'], ['Kannada', 'Kannada'], ['Malayalam', 'Malayalam'], ['Marathi', 'Marathi'],
  ['Bengali', 'Bengali'], ['Gujarati', 'Gujarati'], ['Odia', 'Odia'], ['Punjabi', 'Punjabi'], ['Urdu', 'Urdu'],
];

export function ProgressHeader({ answered = 0, total = 0, language = 'auto', bots = [], currentBot = '' }) {
  const header = makeElement('header', 'app-header-inner');
  const identity = makeElement('div', 'brand-lockup');
  const mark = makeElement('div', 'brand-mark');
  mark.setAttribute('aria-hidden', 'true');
  mark.innerHTML = '<svg viewBox="0 0 32 32" width="27" height="27" fill="none"><path d="M16 3.5 27 9.8v12.4L16 28.5 5 22.2V9.8L16 3.5Z" stroke="currentColor" stroke-width="1.7"/><path d="M10.5 14.2c0-2.2 1.6-3.7 3.8-3.7 2.1 0 3.5 1.5 3.5 3.4 0 3-4.8 2.3-4.8 5.4M16 23.3v.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const words = makeElement('div', 'brand-words');
  const title = makeElement('div', 'brand-name', 'BotCraft');
  const subtitle = makeElement('div', 'brand-subtitle', 'Your shop’s AI assistant');
  words.append(title, subtitle);
  identity.append(mark, words);

  const progress = makeElement('div', 'progress-wrap');
  const progressText = makeElement('div', 'progress-meta');
  progressText.append(makeElement('span', 'progress-label', 'Setup progress'));
  const count = makeElement('span', 'progress-count', total > 0 ? `${answered} / ${total} answered` : 'Starts after your shop type');
  count.setAttribute('aria-label', total > 0 ? `${answered} of ${total} questions answered` : 'Questions are prepared after you share your shop type');
  progressText.append(count);
  const track = makeElement('div', 'progress-track');
  track.setAttribute('role', 'progressbar');
  track.setAttribute('aria-valuemin', '0');
  track.setAttribute('aria-valuemax', String(Math.max(total, 1)));
  track.setAttribute('aria-valuenow', String(answered));
  track.setAttribute('aria-label', 'Business setup progress');
  const fill = makeElement('div', 'progress-fill');
  fill.style.width = `${total > 0 ? Math.min(100, Math.max(0, (answered / total) * 100)) : 0}%`;
  track.append(fill);
  progress.append(progressText, track);

  const tools = makeElement('div', 'header-tools');
  const select = makeElement('select', 'language-select');
  select.setAttribute('aria-label', 'BotCraft language');
  select.title = 'BotCraft language';
  for (const [value, label] of LANGUAGE_CHOICES) {
    const option = makeElement('option', '', label);
    option.value = value;
    option.selected = value === language;
    select.append(option);
  }
  // The owner's bots in this browser, and a way to start another one.
  const botSelect = makeElement('select', 'bot-select');
  botSelect.setAttribute('aria-label', 'My bots');
  botSelect.title = 'My bots';
  bots.forEach((bot, index) => {
    // Bots still in setup have no shop name yet.
    const option = makeElement('option', '', bot.name || `My bot ${index + 1}`);
    option.value = bot.id;
    option.selected = bot.id === currentBot;
    botSelect.append(option);
  });
  const add = makeElement('option', '', '➕ Create new bot');
  add.value = '__new';
  botSelect.append(add);
  const remove = makeElement('option', '', '🗑 Delete this bot and start over…');
  remove.value = '__delete';
  botSelect.append(remove);
  const theme = iconButton('moon', 'Switch to dark mode', 'theme-toggle', 'theme-toggle');
  tools.append(botSelect, select, theme);
  header.append(identity, progress, tools);
  return header;
}

export function QuickChips(options = [], disabled = false) {
  const group = makeElement('div', 'quick-chips');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Quick answers');
  for (const item of options) {
    const button = makeElement('button', 'quick-chip', item.label);
    button.type = 'button';
    button.dataset.action = 'quick-option';
    button.dataset.value = item.value;
    button.dataset.optionId = item.id;
    button.disabled = disabled;
    group.append(button);
  }
  return group;
}

// The next few setup questions, answered together: pick options or write an answer.
export function QuestionForm(message) {
  const form = makeElement('div', 'question-form');
  const locked = Boolean(message.formSent);
  message.questions.forEach((question, index) => {
    const answer = message.form?.[question.id] ?? { selected: [], text: '' };
    const field = makeElement('div', 'question-field');
    const label = makeElement('div', 'question-label', `${index + 1}. ${question.question}`);
    label.id = `question-${message.id}-${question.id}`;
    if (question.mandatory) {
      const required = makeElement('span', 'question-required', ' *');
      required.setAttribute('aria-label', 'required');
      label.append(required);
    }
    field.append(label);
    const choices = [...question.options];
    if (!question.mandatory) choices.push({ value: 'skipped', label: 'Skip' });
    if (choices.length) {
      const group = makeElement('div', 'quick-chips question-choices');
      group.setAttribute('role', 'group');
      group.setAttribute('aria-labelledby', label.id);
      for (const choice of choices) {
        const button = makeElement('button', 'quick-chip question-choice', choice.label);
        button.type = 'button';
        button.dataset.action = 'form-choice';
        button.dataset.messageId = message.id;
        button.dataset.questionId = question.id;
        button.dataset.value = choice.value;
        button.setAttribute('aria-pressed', String(answer.selected.includes(choice.value)));
        button.disabled = locked;
        group.append(button);
      }
      field.append(group);
    }
    const input = makeElement('input', 'question-input');
    input.type = 'text';
    input.maxLength = 500;
    input.value = answer.text;
    input.placeholder = question.options.length ? 'Or write your answer' : 'Write your answer';
    input.setAttribute('aria-labelledby', label.id);
    input.dataset.messageId = message.id;
    input.dataset.questionId = question.id;
    input.disabled = locked;
    field.append(input);
    form.append(field);
  });
  if (message.formError) {
    const error = makeElement('div', 'message-error', message.formError);
    error.setAttribute('role', 'alert');
    form.append(error);
  }
  const submit = makeElement('button', 'question-submit', locked ? 'Answers sent' : 'Send answers');
  submit.type = 'button';
  submit.dataset.action = 'submit-form';
  submit.dataset.messageId = message.id;
  submit.disabled = locked;
  form.append(submit);
  return form;
}

// Link, QR code and poster download for the shop's customer bot.
// An owner update waiting for Confirm (or already saved / cancelled).
export function PlanCard(message) {
  const plan = message.plan;
  const card = makeElement('div', 'plan-card');
  const list = makeElement('ul', 'plan-list');
  for (const line of plan.lines) {
    const item = makeElement('li', line.danger ? 'plan-danger' : '');
    item.append(makeElement('span', 'plan-icon', line.icon), document.createTextNode(` ${line.text}`));
    list.append(item);
  }
  card.append(list);
  if (plan.unclear) card.append(makeElement('p', 'plan-note', plan.unclear));
  const actions = makeElement('div', 'plan-actions');
  const button = (label, action, className = 'quick-chip') => {
    const node = makeElement('button', className, label);
    node.type = 'button';
    node.dataset.action = action;
    node.dataset.messageId = message.id;
    return node;
  };
  if (plan.status === 'pending') actions.append(button('✅ Confirm & update', 'plan-confirm', 'quick-chip plan-confirm'), button('Cancel', 'plan-cancel'));
  else if (plan.status === 'saving') actions.append(makeElement('span', 'plan-status', 'Saving…'));
  else if (plan.status === 'cancelled') actions.append(makeElement('span', 'plan-status', 'Cancelled — nothing was changed.'));
  else if (plan.status === 'done') {
    actions.append(makeElement('span', plan.failed ? 'plan-status plan-warn' : 'plan-status plan-ok', plan.resultText));
    if (plan.undo?.length && plan.undoable) actions.append(button('↩ Undo', 'plan-undo'));
    if (plan.pageUrl) {
      const link = makeElement('a', 'quick-chip', 'See customer page');
      link.href = plan.pageUrl;
      link.target = '_blank';
      link.rel = 'noopener';
      actions.append(link);
    }
  } else if (plan.status === 'undone') actions.append(makeElement('span', 'plan-status plan-ok', '↩ Undone — everything is back as it was.'));
  card.append(actions);
  return card;
}

export function BotReadyCard(message) {
  const card = makeElement('div', 'bot-ready-card');
  if (typeof window.qrcode === 'function') {
    const qr = window.qrcode(0, 'M');
    qr.addData(message.botCard.url);
    qr.make();
    const image = makeElement('img', 'bot-ready-qr');
    image.src = qr.createDataURL(5, 2);
    image.alt = 'QR code for your shop assistant';
    card.append(image);
  }
  const details = makeElement('div', 'bot-ready-details');
  const link = makeElement('a', 'bot-ready-link', message.botCard.url);
  link.href = message.botCard.url;
  link.target = '_blank';
  link.rel = 'noopener';
  const actions = makeElement('div', 'bot-ready-actions');
  const open = makeElement('a', 'question-submit bot-ready-open', 'Open my bot');
  open.href = message.botCard.url;
  open.target = '_blank';
  open.rel = 'noopener';
  const copy = makeElement('button', 'quick-chip', 'Copy link');
  copy.type = 'button';
  copy.dataset.action = 'copy-bot-link';
  copy.dataset.messageId = message.id;
  const poster = makeElement('button', 'quick-chip', 'Download QR poster');
  poster.type = 'button';
  poster.dataset.action = 'download-poster';
  poster.dataset.messageId = message.id;
  const manage = makeElement('a', 'quick-chip bot-ready-manage', 'Owner page: manage my bot');
  manage.title = 'Your owner page: items, prices, photos and answers. Only you can open it, from this browser.';
  // The owner page opens as a full page on the SiteCraft site (with the site menu), not inside the chat box.
  manage.href = '../ai-chatbot-owner.html';
  manage.target = '_top';
  const another = makeElement('button', 'quick-chip', '➕ Create another bot');
  another.type = 'button';
  another.dataset.action = 'new-bot';
  actions.append(open, copy, poster, manage, another);
  details.append(link, actions);
  card.append(details);
  card.append(BotExtras(message));
  card.append(OwnerHelp(message.botCard.openQuestions || 0));
  return card;
}

// Optional extras offered once the bot is ready: talk mode and WhatsApp orders.
const EXTRAS = [
  ['voice', '🎙️ Add voice mode?', 'Your customers can talk to your bot and hear the answers — no typing. Helpful for elders and busy customers.', 'Add voice mode', 'Voice mode is on ✓'],
  ['cart', '🛒 Take orders on WhatsApp?', 'Customers at home can add your items to a cart and send the order to your WhatsApp; you confirm the total and payment there. Customers in your shop don\'t need it.', 'Turn on WhatsApp orders', 'WhatsApp orders are on ✓'],
];

function BotExtras(message) {
  const box = makeElement('div', 'bot-extras');
  box.append(makeElement('p', 'bot-extras-title', 'Make your bot more helpful (optional)'));
  for (const [key, title, text, action, done] of EXTRAS) {
    const row = makeElement('div', 'bot-extra');
    const words = makeElement('div', 'bot-extra-words');
    words.append(makeElement('strong', '', title), makeElement('span', '', text));
    row.append(words);
    if (message.botCard.features?.[key]) row.append(makeElement('span', 'bot-extra-done', done));
    else {
      const button = makeElement('button', 'quick-chip', action);
      button.type = 'button';
      button.dataset.action = 'enable-extra';
      button.dataset.feature = key;
      button.dataset.messageId = message.id;
      row.append(button);
    }
    box.append(row);
  }
  box.append(makeElement('p', 'bot-extras-note', 'You can turn these on or off any time in Manage my bot → Bot buttons.'));
  return box;
}

const UPDATE_STEPS = [
  'Tap "Owner page: manage my bot". This is your owner page — only you can open it, from this browser.',
  'New item: Items → "+ Add item" → name, price, details and a photo → "Save item".',
  'Price changed: find the item → "Edit" → change the price → "Save item".',
  'Item finished: "Mark out of stock". When it is back, "Mark in stock".',
  'Photos: add your main shop photo, your photo and up to 10 gallery photos.',
  'Customer questions: answer the questions your bot could not answer. From then on the bot uses your answer.',
  'Offers, timings or any other detail: just tell BotCraft here in this chat (for example "Sunday also open").',
  'Your customers see every change straight away. No need to print the QR code again.',
];

// What the owner can update and how, under the bot card and on the owner page.
export function OwnerHelp(openQuestions = 0) {
  const help = makeElement('div', 'owner-help');
  help.append(makeElement('p', 'owner-help-text', 'Update your bot any time from "Manage my bot". Every change shows in your customer bot right away.'));
  if (openQuestions > 0) {
    const alert = makeElement('a', 'owner-help-alert', `🔔 ${openQuestions} customer question${openQuestions === 1 ? '' : 's'} or request${openQuestions === 1 ? '' : 's'} waiting — open Manage my bot`);
    alert.href = '../ai-chatbot-owner.html#questions';
    alert.target = '_top';
    help.append(alert);
  }
  const steps = makeElement('details', 'owner-help-steps');
  steps.append(makeElement('summary', '', 'How do I update my bot?'));
  const list = makeElement('ol');
  for (const step of UPDATE_STEPS) list.append(makeElement('li', '', step));
  steps.append(list);
  help.append(steps);
  help.append(makeElement('p', 'owner-help-note', '💡 The more detail you give (prices, sizes, materials, policies), the more detailed answers your customers get.'));
  return help;
}

export function TypingIndicator() {
  const row = makeElement('div', 'typing-row');
  const avatar = makeElement('div', 'bot-avatar bot-avatar-small', 'b');
  avatar.setAttribute('aria-hidden', 'true');
  const bubble = makeElement('div', 'typing-bubble');
  bubble.setAttribute('role', 'status');
  bubble.setAttribute('aria-label', 'BotCraft is typing');
  for (let i = 0; i < 3; i++) {
    const dot = makeElement('span', 'typing-dot');
    dot.setAttribute('aria-hidden', 'true');
    bubble.append(dot);
  }
  row.append(avatar, bubble);
  return row;
}

export function FileCard(attachment) {
  const card = makeElement('div', 'message-file-card');
  const badge = makeElement('div', 'file-type-icon');
  badge.append(icon('file'));
  const meta = makeElement('div', 'file-meta');
  const name = makeElement('div', 'file-name', attachment.name);
  name.title = attachment.name;
  const details = makeElement('div', 'file-details', `${(attachment.extension || 'FILE').toUpperCase()} · ${formatBytes(attachment.size)}`);
  meta.append(name, details);
  const link = makeElement('a', 'file-open-link');
  link.href = attachment.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', `Open or download ${attachment.name}`);
  link.append(icon('download'));
  link.append(makeElement('span', '', 'Open'));
  card.append(badge, meta, link);
  return card;
}

function renderAttachment(attachment) {
  if (attachment.isImage) {
    const button = makeElement('button', 'message-image-button');
    button.type = 'button';
    button.dataset.action = 'open-image';
    button.dataset.attachmentId = attachment.id;
    button.setAttribute('aria-label', `Open image ${attachment.name} in enlarged view`);
    const image = makeElement('img', 'message-image');
    image.src = attachment.url;
    image.alt = attachment.name;
    image.loading = 'lazy';
    button.append(image);
    return button;
  }
  return FileCard(attachment);
}

export function MessageBubble(message) {
  const row = makeElement('article', `message-row message-${message.role}`);
  row.dataset.messageId = message.id;
  if (message.role === 'assistant') {
    const avatar = makeElement('div', 'bot-avatar', 'b');
    avatar.setAttribute('aria-hidden', 'true');
    row.append(avatar);
  }

  const column = makeElement('div', 'message-column');
  const bubble = makeElement('div', `message-bubble ${message.role === 'user' ? 'user-bubble' : 'assistant-bubble'} ${message.status === 'failed' ? 'bubble-failed' : ''}`);
  if (message.text) {
    const paragraph = makeElement('p', 'message-text', message.text);
    bubble.append(paragraph);
  }
  if (message.attachments?.length) {
    const attachments = makeElement('div', message.attachments.some(a => a.isImage) ? 'message-attachments image-attachments' : 'message-attachments');
    for (const attachment of message.attachments) attachments.append(renderAttachment(attachment));
    bubble.append(attachments);
  }
  if (message.status === 'failed') {
    const error = makeElement('div', 'message-error', message.error || 'Message failed to send.');
    bubble.append(error);
  }
  column.append(bubble);

  if (message.photo && !message.photoUsed) {
    const buttons = makeElement('div', 'quick-chips');
    const sendPhoto = makeElement('button', 'quick-chip', '📷 Send photo');
    sendPhoto.type = 'button';
    sendPhoto.dataset.action = 'photo-send';
    buttons.append(sendPhoto);
    if (message.photo.optional) {
      const skip = makeElement('button', 'quick-chip', 'Skip');
      skip.type = 'button';
      skip.dataset.action = 'photo-skip';
      skip.dataset.key = message.photo.key;
      skip.dataset.messageId = message.id;
      buttons.append(skip);
    }
    column.append(buttons);
  }
  if (message.botCard) column.append(BotReadyCard(message));
  if (message.plan) column.append(PlanCard(message));
  if (message.questions?.length) column.append(QuestionForm(message));

  if (message.options?.length) {
    column.append(QuickChips(message.options, Boolean(message.optionsUsed)));
    if (message.optionsUsed) column.append(makeElement('div', 'options-used-note', 'Answer selected'));
  }

  const footer = makeElement('div', 'message-footer');
  footer.append(makeElement('time', 'message-time', formatTime(message.time)));
  const actions = makeElement('div', 'message-actions');
  const copy = iconButton('copy', 'Copy message', 'copy-button', 'copy-message');
  copy.dataset.messageId = message.id;
  if (message.text) actions.append(copy);
  if (message.status === 'failed') {
    const retry = iconButton('retry', 'Retry sending this message', 'retry-button has-label', 'retry-message');
    retry.append(makeElement('span', 'button-label', 'Retry'));
    retry.dataset.messageId = message.id;
    actions.append(retry);
  }
  footer.append(actions);
  column.append(footer);
  row.append(column);
  return row;
}

export function MessageList(messages, typing = false) {
  const list = makeElement('div', 'message-list-inner');
  for (const message of messages) list.append(MessageBubble(message));
  if (typing) list.append(TypingIndicator());
  return list;
}

export function AttachmentTray(attachments = []) {
  const tray = makeElement('div', 'attachment-tray');
  tray.hidden = attachments.length === 0;
  tray.setAttribute('aria-label', 'Attachments ready to send');
  for (const attachment of attachments) {
    const item = makeElement('div', `attachment-preview ${attachment.isImage ? 'attachment-preview-image' : ''}`);
    item.dataset.attachmentId = attachment.id;
    if (attachment.isImage) {
      const img = makeElement('img', 'tray-thumbnail');
      img.src = attachment.url;
      img.alt = '';
      item.append(img);
    } else {
      const fileMark = makeElement('span', 'tray-file-icon');
      fileMark.append(icon('file'));
      item.append(fileMark);
    }
    const meta = makeElement('div', 'tray-meta');
    const name = makeElement('div', 'tray-file-name', attachment.name);
    name.title = attachment.name;
    const size = makeElement('div', 'tray-file-size', formatBytes(attachment.size));
    meta.append(name, size);
    const remove = iconButton('close', `Remove ${attachment.name}`, 'remove-attachment-button', 'remove-attachment');
    remove.dataset.attachmentId = attachment.id;
    item.append(meta, remove);
    tray.append(item);
  }
  return tray;
}

export function AttachMenu() {
  const wrapper = makeElement('div', 'attach-menu-wrap');
  const trigger = iconButton('plus', 'Attach a photo or file', 'attach-trigger', 'toggle-attach-menu');
  trigger.setAttribute('aria-haspopup', 'true');
  trigger.setAttribute('aria-expanded', 'false');
  const menu = makeElement('div', 'attach-menu');
  menu.hidden = true;
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', 'Attach a file');

  const items = [
    { action: 'camera', glyph: '◉', label: 'Camera', hint: 'Take a photo' },
    { action: 'gallery', glyph: '▧', label: 'Photo gallery', hint: 'Choose images' },
    { action: 'files', glyph: '↥', label: 'File', hint: 'PDF, Word, Excel, CSV, TXT' },
  ];
  for (const item of items) {
    const button = makeElement('button', 'attach-menu-item');
    button.type = 'button';
    button.dataset.action = 'open-picker';
    button.dataset.picker = item.action;
    button.setAttribute('role', 'menuitem');
    const glyph = makeElement('span', 'attach-menu-glyph', item.glyph);
    glyph.setAttribute('aria-hidden', 'true');
    const words = makeElement('span', 'attach-menu-words');
    words.append(makeElement('strong', '', item.label), makeElement('small', '', item.hint));
    button.append(glyph, words);
    menu.append(button);
  }

  const camera = makeElement('input', 'visually-hidden-file-input');
  camera.type = 'file'; camera.accept = 'image/*'; camera.capture = 'environment'; camera.multiple = false;
  camera.dataset.pickerInput = 'camera'; camera.setAttribute('aria-label', 'Take a photo');
  const gallery = makeElement('input', 'visually-hidden-file-input');
  gallery.type = 'file'; gallery.accept = 'image/*'; gallery.multiple = true;
  gallery.dataset.pickerInput = 'gallery'; gallery.setAttribute('aria-label', 'Choose photos');
  const files = makeElement('input', 'visually-hidden-file-input');
  files.type = 'file'; files.accept = '.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,text/plain';
  files.multiple = true; files.dataset.pickerInput = 'files'; files.setAttribute('aria-label', 'Choose documents');
  wrapper.append(trigger, menu, camera, gallery, files);
  return wrapper;
}

export function InputBar(attachments = [], error = '', micActive = false) {
  const dock = makeElement('section', 'input-dock');
  dock.setAttribute('aria-label', 'Message composer');
  dock.append(AttachmentTray(attachments));
  const errorBox = makeElement('div', 'composer-error', error);
  errorBox.hidden = !error;
  errorBox.id = 'composerError';
  errorBox.setAttribute('role', 'status');
  dock.append(errorBox);

  const form = makeElement('form', 'composer-form');
  form.id = 'composerForm';
  form.noValidate = true;
  const row = makeElement('div', 'composer-row');
  const attach = AttachMenu();
  const textareaWrap = makeElement('div', 'textarea-wrap');
  const textarea = makeElement('textarea', 'message-input');
  textarea.id = 'messageInput';
  textarea.rows = 1;
  textarea.placeholder = 'Reply to BotCraft…';
  textarea.maxLength = 6000;
  textarea.setAttribute('aria-label', 'Write your answer');
  textarea.setAttribute('aria-describedby', 'composerHint composerError');
  textareaWrap.append(textarea);
  // The phone turns speech into text (browsers without it get no mic button).
  const speechSupported = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition || (navigator.mediaDevices?.getUserMedia && window.MediaRecorder));
  const mic = iconButton('mic', micActive ? 'Stop listening' : 'Speak your answer', `mic-button${micActive ? ' mic-active' : ''}`, 'toggle-mic');
  mic.setAttribute('aria-pressed', String(micActive));
  mic.hidden = !speechSupported;
  const send = iconButton('send', 'Send message', 'send-button', 'send-message');
  send.type = 'submit';
  send.disabled = true;
  row.append(attach, textareaWrap, mic, send);
  form.append(row);
  dock.append(form);
  const hint = makeElement('div', 'composer-hint', 'Enter to send · Shift + Enter for a new line');
  hint.id = 'composerHint';
  dock.append(hint);
  return dock;
}

export function ImageLightbox(attachment) {
  const content = makeElement('div', 'lightbox-content');
  const top = makeElement('div', 'lightbox-topbar');
  const title = makeElement('div', 'lightbox-title', attachment?.name ?? 'Image preview');
  title.id = 'lightboxTitle';
  const actions = makeElement('div', 'lightbox-actions');
  const zoom = iconButton('zoom', 'Zoom image', 'lightbox-zoom', 'toggle-lightbox-zoom');
  const close = iconButton('close', 'Close image preview', 'lightbox-close', 'close-lightbox');
  actions.append(zoom, close);
  top.append(title, actions);
  const stage = makeElement('div', 'lightbox-image-stage');
  const img = makeElement('img', 'lightbox-image');
  img.src = attachment?.url ?? '';
  img.alt = attachment?.name ?? 'Selected image';
  img.tabIndex = 0;
  img.dataset.action = 'toggle-lightbox-zoom';
  stage.append(img);
  const tip = makeElement('div', 'lightbox-tip', 'Select the image or use Zoom to enlarge it');
  content.append(top, stage, tip);
  return content;
}