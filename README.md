# @extenbox/date-picker

An extensible date-picker foundation for Jalali (Persian) and Gregorian calendars. Calendar system, interaction mode, and visual design are configured independently.

## Install

```bash
npm install @extenbox/date-picker
```

## Basic usage

```js
import ExtenboxDatePicker from "@extenbox/date-picker";
import "@extenbox/date-picker/styles.css";

const picker = new ExtenboxDatePicker("#date", {
  calendar: "jalali",
  design: "datetoyear",
  mode: "step",
  locale: "fa-IR",
  onChange(date) {
    console.log(date);
  }
});
```

## Configuration

- `calendar`: `jalali` or `gregorian`
- `design`: `datetoyear`, `classic`, `minimal`, or `modern`
- `mode`: `step`, `calendar`, `range`, `time`, or `datetime`
- `locale`: locale used for labels and number formatting (default: `fa-IR`)
- `direction`: `auto`, `rtl`, or `ltr`
- `value`, `min`, `max`: optional date values accepted by JavaScript's Date constructor
- `onChange(date)`: callback receiving a JavaScript Date

## Extending

```js
import { registerDatePickerDesign, registerDatePickerMode } from "@extenbox/date-picker";

registerDatePickerDesign("my-design", (root, api) => {
  // Render your own UI and return { getValue, setValue, destroy }.
});
registerDatePickerMode("my-mode", (root, api, defaultDesign) => {
  // Implement a mode; return an instance with getValue/setValue/destroy.
  return defaultDesign(root, api);
});
```

## Current implementation status

This is the first development release. The step picker is implemented. The other built-in mode/design names are registered compatibility starting points and currently reuse the step UI; range selection, time selection, and distinct visual themes are not yet implemented. Calendar conversion uses the browser's Intl Persian calendar support.

## Browser support

Requires a modern browser with ES modules and `Intl.DateTimeFormat` Persian-calendar support.


## Use directly in HTML (no npm)

The standalone browser build is available at `dist/datepicker.js`. It includes the styles and automatically initializes elements carrying the `datepicker` attribute.

```html
<div datepicker
     data-calendar="jalali"
     data-design="datetoyear"
     data-mode="step"></div>
<script src="./dist/datepicker.js"></script>
```

Supported data attributes: `data-calendar`, `data-design`, `data-mode`, `data-locale`, `data-direction`, and `data-placeholder`.

You can also initialize manually after loading the script:

```html
<div id="date"></div>
<script src="./dist/datepicker.js"></script>
<script>
  const picker = new ExtenboxDatePicker("#date", {
    calendar: "jalali",
    design: "datetoyear",
    mode: "step"
  });
</script>
```

The global `ExtenboxDatePicker` constructor, `ExtenboxDatePicker.init(element)`, and `ExtenboxDatePicker.initAll()` are exposed for classic scripts. No ES modules, npm, or bundler are required for this usage.
