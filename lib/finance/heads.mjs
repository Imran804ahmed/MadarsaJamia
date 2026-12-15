// Super heads and sub heads of the legacy "Amount Purpose".
//
// A super head (e.g. Construction) owns the money: its IN, OUT and remaining balance are counted on
// the super head. A sub head (e.g. Cement) is only detail — it is what the slip stores as its purpose,
// so it can be filtered and broken down, but it never has a balance of its own.
// No database change: a slip's amount_purpose is either a super head, a sub head, or a plain head.
// The ledger already sends every sub head below to the super head's fund (seedData PURPOSE_MAP).
// Plain module with no imports, used by both the pages and the API.

export const SUB_HEADS = {
  'Complex Jamia Ali': {
    'Construction / تعمیرات': [
      'Cement / سیمنٹ',
      'Labour / مزدوری',
      'Crush / کرش',
      'Iron-rod / سریا',
      'Water Profing / واٹر پروفنگ-ڈامر',
      'Land / زمین',
      'Salaries / تنخواہیں',
      'Complex Expenses / کمپلیکس',
    ],
  },
};

// Slip-only sub head of an IN slip (finances_slip.sub_head): printed on the receipt, never counted,
// filtered or posted. Returns the sub head when it belongs to the slip's super head, else null.
export function slipSubHead(idara, payMode, purpose, subHead) {
  if (payMode !== 'IN' || !subHead) return null;
  return subHeadsOf(idara, superHeadOf(idara, purpose)).includes(subHead) ? subHead : null;
}

// New slips: IN (and transfers) are entered on the super head only; OUT must name one of its sub heads.
// Returns an error message, or null when the purpose is fine. Old slips are not checked.
export function newSlipPurposeError(idara, payMode, purpose) {
  const head = superHeadOf(idara, purpose);
  if (!subHeadsOf(idara, head).length) return null;
  if (payMode === 'OUT' && purpose === head) return `Choose a Sub Head of ${head} for an OUT slip.`;
  if (payMode !== 'OUT' && purpose !== head) return `${payMode === 'IN' ? 'IN slips' : 'Transfers'} go to ${head} only, without a Sub Head.`;
  return null;
}

// With no idara, every idara's heads are searched.
const groupsFor = (idara) => (idara ? [SUB_HEADS[idara] || {}] : Object.values(SUB_HEADS));

// The super head a purpose belongs to; a purpose that is not a sub head is its own head.
export function superHeadOf(idara, purpose) {
  for (const group of groupsFor(idara)) {
    for (const [head, subs] of Object.entries(group)) if (subs.includes(purpose)) return head;
  }
  return purpose;
}

export function subHeadsOf(idara, head) {
  for (const group of groupsFor(idara)) if (group[head]) return group[head];
  return [];
}

export const isSubHead = (idara, purpose) => superHeadOf(idara, purpose) !== purpose;

// Every stored purpose that counts towards a head: the head itself and its sub heads.
export const purposesUnder = (idara, head) => [head, ...subHeadsOf(idara, head)];

// Drops sub heads from a dropdown list of { value, label } (they are chosen in a second dropdown).
export const topLevelOptions = (idara, options) => options.filter((o) => !isSubHead(idara, o.value));
