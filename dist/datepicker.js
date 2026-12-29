/* Extenbox DatePicker - standalone browser build. No npm or module loader required. */
(function (global) {
"use strict";
const DEFAULTS = {
  calendar: "jalali",
  design: "datetoyear",
  mode: "step",
  locale: "fa-IR",
  direction: "auto",
  value: null,
  min: null,
  max: null,
  placeholder: null,
  time: false,
  closeOnSelect: true,
  onChange: null
};

const pad = n => String(n).padStart(2, "0");
const cloneDate = d => new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds());

function jalaliParts(date) {
  const parts = new Intl.DateTimeFormat("en-u-ca-persian", {
    year: "numeric", month: "numeric", day: "numeric", numberingSystem: "latn"
  }).formatToParts(date);
  const get = type => Number(parts.find(p => p.type === type)?.value);
  return { year: get("year"), month: get("month"), day: get("day") };
}

function jalaliToDate(year, month, day) {
  // Find the Gregorian day whose Intl Persian-calendar fields match the requested date.
  const approx = new Date(Date.UTC(year + 621, month < 7 ? 2 : 8, 1));
  let lo = Date.UTC(approx.getUTCFullYear(), approx.getUTCMonth() - 2, 1);
  let hi = Date.UTC(approx.getUTCFullYear(), approx.getUTCMonth() + 3, 1);
  const target = year * 372 + month * 31 + day;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2 / 86400000) * 86400000;
    const p = jalaliParts(new Date(mid));
    const key = p.year * 372 + p.month * 31 + p.day;
    if (key === target) return new Date(mid);
    if (key < target) lo = mid + 86400000;
    else hi = mid - 86400000;
  }
  throw new RangeError("Invalid Jalali date");
}

function parts(date, calendar) {
  return calendar === "jalali" ? jalaliParts(date) : {
    year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate()
  };
}
function fromParts(p, calendar) {
  return calendar === "jalali"
    ? jalaliToDate(p.year, p.month, p.day)
    : new Date(p.year, p.month - 1, p.day);
}
function monthLength(year, month, calendar) {
  const next = month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
  return Math.round((fromParts(next, calendar) - fromParts({ year, month, day: 1 }, calendar)) / 86400000);
}

const designs = new Map();
const modes = new Map();

function registerDatePickerDesign(name, renderer) {
  if (!name || typeof renderer !== "function") throw new TypeError("A design name and renderer are required");
  designs.set(name, renderer);
}
function registerDatePickerMode(name, controller) {
  if (!name || typeof controller !== "function") throw new TypeError("A mode name and controller are required");
  modes.set(name, controller);
}

function textDate(date, calendar, locale) {
  if (!date) return "";
  return new Intl.DateTimeFormat(locale, {
    calendar: calendar === "jalali" ? "persian" : "gregory",
    year: "numeric", month: "2-digit", day: "2-digit"
  }).format(date);
}

function buildStepPicker(root, api) {
  const { options } = api;
  let current = options.value ? new Date(options.value) : null;
  let cursor = current ? parts(current, options.calendar) : parts(new Date(), options.calendar);
  let stage = "year";
  const monthsFa = ["فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"];
  const monthsEn = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const fa = options.locale.startsWith("fa");
  const months = options.calendar === "jalali" ? monthsFa : monthsEn;
  const fmt = n => new Intl.NumberFormat(options.locale, {useGrouping:false}).format(n);
  const withinBounds = d => (!options.min || d >= new Date(options.min)) && (!options.max || d <= new Date(options.max));
  const emit = d => {
    current = d;
    root.querySelector("input").value = textDate(d, options.calendar, options.locale);
    root.dispatchEvent(new CustomEvent("change", { bubbles: true, detail: { date: cloneDate(d), value: d.toISOString(), calendar: options.calendar } }));
    options.onChange?.(cloneDate(d));
    if (options.closeOnSelect) panel.hidden = true;
  };
  root.classList.add("ex-date-picker");
  root.innerHTML = "";
  const input = document.createElement("input");
  input.type = "text"; input.readOnly = true; input.placeholder = options.placeholder || (fa ? "انتخاب تاریخ" : "Select date");
  input.setAttribute("aria-haspopup", "dialog");
  const panel = document.createElement("div"); panel.className = "exdp-panel"; panel.hidden = true;
  root.append(input, panel);
  input.addEventListener("click", () => { panel.hidden = !panel.hidden; render(); });
  const render = () => {
    panel.innerHTML = "";
    const head = document.createElement("div"); head.className = "exdp-head";
    const title = document.createElement("strong");
    title.textContent = stage === "year" ? (fa ? "انتخاب سال" : "Choose year") : stage === "month" ? fmt(cursor.year) : months[cursor.month-1] + " " + fmt(cursor.year);
    const back = document.createElement("button"); back.type="button"; back.textContent = "‹"; back.setAttribute("aria-label", fa ? "بازگشت" : "Back");
    back.disabled = stage === "year"; back.addEventListener("click", () => { stage = stage === "day" ? "month" : "year"; render(); });
    head.append(back,title); panel.append(head);
    const grid = document.createElement("div"); grid.className = "exdp-grid";
    if (stage === "year") {
      const base = Math.floor(cursor.year / 12) * 12;
      for (let y=base; y<base+12; y++) add(y, fmt(y), () => { cursor.year=y; stage="month"; render(); }, y===cursor.year);
    } else if (stage === "month") {
      months.forEach((m,i) => add(i+1, m, () => { cursor.month=i+1; stage="day"; render(); }, i+1===cursor.month));
    } else {
      const count = monthLength(cursor.year,cursor.month,options.calendar);
      for (let d=1; d<=count; d++) add(d,fmt(d),() => { const date=fromParts({...cursor,day:d},options.calendar); if(withinBounds(date)) emit(date); }, current && parts(current,options.calendar).day===d && parts(current,options.calendar).month===cursor.month && parts(current,options.calendar).year===cursor.year, !withinBounds(fromParts({...cursor,day:d},options.calendar)));
    }
    function add(value,label,fn,selected,disabled=false) {
      const b=document.createElement("button"); b.type="button"; b.textContent=label;
      if(selected) b.classList.add("is-selected"); b.disabled=disabled; b.addEventListener("click",fn); grid.append(b);
    }
    panel.append(grid);
    if(stage==="day") { const foot=document.createElement("div"); foot.className="exdp-foot"; foot.textContent=fa ? "روز را انتخاب کنید" : "Select a day"; panel.append(foot); }
  };
  if(current) input.value=textDate(current,options.calendar,options.locale);
  render();
  return { destroy(){root.innerHTML="";root.classList.remove("ex-date-picker");}, getValue(){return current ? cloneDate(current) : null;}, setValue(v){current=v?new Date(v):null;cursor=current?parts(current,options.calendar):cursor;input.value=textDate(current,options.calendar,options.locale);} };
}

function buildCalendarPicker(root, api) {
  // Calendar mode shares the reliable step engine for now; registered designs can replace it.
  return buildStepPicker(root, api);
}

registerDatePickerDesign("datetoyear", buildStepPicker);
registerDatePickerDesign("classic", buildCalendarPicker);
registerDatePickerDesign("minimal", buildCalendarPicker);
registerDatePickerDesign("modern", buildCalendarPicker);
registerDatePickerMode("step", (root, api) => buildStepPicker(root, api));
registerDatePickerMode("calendar", (root, api) => buildCalendarPicker(root, api));
registerDatePickerMode("range", (root, api) => buildStepPicker(root, api));
registerDatePickerMode("time", (root, api) => buildStepPicker(root, api));
registerDatePickerMode("datetime", (root, api) => buildStepPicker(root, api));

class ExtenboxDatePicker {
  constructor(target, config = {}) {
    this.root = typeof target === "string" ? document.querySelector(target) : target;
    if (!this.root) throw new Error("ExtenboxDatePicker: target element was not found");
    this.options = { ...DEFAULTS, ...config };
    if (!["jalali","gregorian"].includes(this.options.calendar)) throw new Error("calendar must be jalali or gregorian");
    const mode = modes.get(this.options.mode);
    const design = designs.get(this.options.design);
    if (!mode) throw new Error("Unknown date picker mode: " + this.options.mode);
    if (!design) throw new Error("Unknown date picker design: " + this.options.design);
    const api = { options: this.options, calendar: { parts, fromParts, monthLength } };
    this.instance = mode(this.root, api, design) || design(this.root, api);
    this.root.dataset.calendar = this.options.calendar;
    this.root.dataset.design = this.options.design;
    this.root.dataset.mode = this.options.mode;
    if (this.options.direction !== "auto") this.root.dir = this.options.direction;
  }
  getValue() { return this.instance?.getValue?.() ?? null; }
  setValue(value) { this.instance?.setValue?.(value); return this; }
  destroy() { this.instance?.destroy?.(); }
}

var styles = ".ex-date-picker{position:relative;display:inline-block;min-width:240px;font-family:inherit;color:#20242b}\n.ex-date-picker input{box-sizing:border-box;width:100%;padding:11px 13px;border:1px solid #d5d9e0;border-radius:10px;background:#fff;color:inherit;font:inherit;cursor:pointer}\n.exdp-panel{position:absolute;z-index:1000;top:calc(100% + 7px);inset-inline-start:0;width:min(320px,90vw);padding:14px;border:1px solid #e3e6eb;border-radius:14px;background:#fff;box-shadow:0 12px 36px #1720331c}\n.exdp-panel[hidden]{display:none}.exdp-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}\n.exdp-head button,.exdp-grid button{font:inherit;border:0;background:#f4f6f8;color:inherit;border-radius:9px;min-height:38px;padding:7px 10px;cursor:pointer}\n.exdp-head button:disabled,.exdp-grid button:disabled{opacity:.35;cursor:not-allowed}\n.exdp-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}\n.exdp-grid button:hover:not(:disabled){background:#e8edf5}.exdp-grid button.is-selected{background:#263f70;color:#fff}\n.exdp-foot{margin-top:12px;padding-top:10px;border-top:1px solid #edf0f3;font-size:12px;color:#727987}\n";
if (!document.getElementById("extenbox-datepicker-styles")) {
  var style = document.createElement("style");
  style.id = "extenbox-datepicker-styles";
  style.textContent = styles;
  document.head.appendChild(style);
}
global.ExtenboxDatePicker = ExtenboxDatePicker;
global.registerDatePickerDesign = registerDatePickerDesign;
global.registerDatePickerMode = registerDatePickerMode;

function parseOptions(el) {
  return {
    calendar: el.getAttribute("data-calendar") || "jalali",
    design: el.getAttribute("data-design") || "datetoyear",
    mode: el.getAttribute("data-mode") || "step",
    locale: el.getAttribute("data-locale") || (el.getAttribute("data-calendar") === "gregorian" ? "en-US" : "fa-IR"),
    direction: el.getAttribute("data-direction") || "auto",
    placeholder: el.getAttribute("data-placeholder") || null
  };
}
function init(root) {
  if (root.__extenboxDatePicker) return root.__extenboxDatePicker;
  root.__extenboxDatePicker = new ExtenboxDatePicker(root, parseOptions(root));
  return root.__extenboxDatePicker;
}
function scan(scope) {
  (scope || document).querySelectorAll("[datepicker]:not([data-datepicker-manual])").forEach(init);
}
global.ExtenboxDatePicker.init = init;
global.ExtenboxDatePicker.initAll = scan;
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", function () { scan(document); });
} else {
  scan(document);
}
})(window);
