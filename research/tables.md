# Tables: what to build, and why

Written December 2026, before any code. It ends with a proposal and the questions still open.

## What people need from a table

1. **To read.** Line things up, tell rows apart, keep the headings in view, find a number. Most tables are only this; our docs have about fifty of them.
2. **To work through a list.** Sort, filter, choose some rows and do something with them, go to the next page. Orders, people, files.
3. **To work in the cells.** Move with the arrows, edit in place, copy and paste to a spreadsheet, a hundred thousand rows.

Each is a step on from the last. A table for reading must not pay for the third in code, in markup or in how it's read aloud.

## What the accessibility rules say

From the WAI-ARIA Authoring Practices ([grid](https://www.w3.org/WAI/ARIA/apg/patterns/grid/), [sortable table](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/)):

- **Table or grid is decided by the keyboard, not by the looks.** In a table every link and button is a Tab stop, and the arrows belong to the reader. A grid is one Tab stop, and the arrows move from cell to cell.
- A grid must manage focus: arrows, Home / End, Ctrl+Home / End, Page Up / Down; Enter or F2 to go into a cell, Escape to come out.
- Sorting is a real button inside the `<th>`, which fills it. `aria-sort` goes only on the sorted column. How to sort is said once, in the caption.
- When not all rows are in the page: `aria-rowcount` on the table, `aria-rowindex` on each row.

So: a table for 1 and 2, and a grid only when asked for. Making every table a grid takes the screen reader's own table keys away from people who only want to read.

## What browsers do (measured)

Firefox 162, 8 columns, on this machine. A frame is about 16 ms.

| Rows in the page | First draw | Scrolling, per frame | One cell gets longer | Reversing the order |
|---|---|---|---|---|
| 200 | 6 ms | 17 ms | 1 ms | 4 ms |
| 1,000 | 17 ms | 16 ms | 8 ms | 17 ms |
| 5,000 | 92 ms | 16 ms | 43 ms | 97 ms |
| 5,000, fixed column widths | 72 ms | 17 ms | 9 ms | 86 ms |
| 20,000 | 377 ms | 15 ms | 178 ms | 385 ms |
| Only the rows in view, of 20,000 or 1,000,000 | 1 ms | 0.2 ms of work | – | – |

What follows from it:

- **A plain table scrolls smoothly even with 20,000 rows.** What gets slow is building it, and any change that makes the browser measure every column again.
- **Up to about 1,000 rows, keep all of them in the page.** Find-in-page, printing, copying and screen readers then work as they do everywhere.
- **Above that, only the rows in view,** with column widths held fixed.
- **`content-visibility` is no way out.** It does nothing on a `<tr>`: table rows can't be [contained in size](https://www.w3.org/TR/css-contain-2/). Others who tried it on rows [measured no gain](https://github.com/forinda/clarusjs/issues/843).
- **Firefox stops at about 17.9 million pixels of scrolling,** some 560,000 rows. Beyond that the scroll position has to be scaled.

Not measured yet: Chrome and Safari, and a sticky first column while scrolling sideways.

## What others do

[TanStack Table](https://www.simple-table.com/blog/tanstack-table-vs-ag-grid-comparison) is logic without a look: you draw everything. AG Grid is finished and does nearly everything, at several hundred kilobytes, with grouping and pivoting partly behind a licence. (These comparisons come from blogs, some of them competitors; the sizes vary a lot between them.) Both take data and columns from JavaScript, so there's no table until the script has run.

The gap between them is where we'd be: **finished, small, themed, and a real `<table>` in the page.**

## Proposal

**Your own `<table>`, made better.**

```html
<forgo-table sortable sticky>
  <table>
    <caption>Orders</caption>
    <thead><tr><th>Order<th>Customer<th data-type="number">Total</thead>
    <tr><td>1042<td>Ada<td>€21.00
  </table>
</forgo-table>
```

It's there before any script, search engines read it, your links and buttons in it are yours, and any framework can fill it. For data from code, `columns` and `rows` (or a `source` that fetches a page at a time) make the same table, in the same place.

Its look would come from a sheet limited to its own table with `@scope`, as `forgo-prose` does. That widens the one exception in tenet 4 of CLAUDE.md, so it needs saying yes to.

**Three steps, each useful alone:**

| | What it has |
|---|---|
| **A. Reading** | Looks for rows, lines and stripes; headings and first column that stay; numbers aligned by their decimals; totals; sorting; what to do where it's narrow; loading (skeleton) and nothing there (empty state); printing |
| **B. Working** | Choosing rows, and a bar for what to do with them; searching and filtering; pages, or more as you scroll; widths, order and hiding of columns, remembered; rows that open |
| **C. Cells** | Only the rows in view; arrows from cell to cell; editing with our own fields; copying to and from a spreadsheet; groups with subtotals; saving as CSV |

**Not planned:** formulas, pivoting, charts in cells beyond what a slot allows. That's a spreadsheet.

**Where it's narrow** there are three honest answers, and no single one suits every table: scroll sideways with the first column staying, hide the columns that matter least, or turn each row into a card. All three, chosen by the page; scrolling is what happens unless you say otherwise, because it never hides anything.

## Built so far

**A. Reading** (`src/components/table/`). Decided along the way:
- What a column holds is worked out from its cells; a `<forgo-column>` corrects it. No attribute on your headings or cells is needed.
- The table is styled by plain selectors that go from `forgo-table` down by single steps, not by `@scope`: nothing in a cell can match.
- What a column needs (its side, its name on a card, whether it shows) is a variable with its number, set on `forgo-table`. Rows added later are right at once.
- With 1,000 rows of 8 columns, first draw is 80 ms against 21 ms for the bare table, in Firefox. Sorting them takes under 170 ms. To improve in the speed audit.

**B. Working.**
- The box to choose a row and the arrow to open it share one cell in front, so a table that has both loses little room.
- Rows from code are made only for the page that shows. Yours are hidden and shown, and never moved unless they're sorted.
- A heading's filter follows from what the column holds: a list for up to 50 different values, a word for more, from and to for numbers and dates.
- Widths by keyboard are Shift and an arrow on a heading, so the lines between headings aren't stops for Tab.
- With a `source` the table only asks: it never sorts, filters or cuts what it's given.

**C. Cells.**
- Past 1,000 rows from code, only the ones in view are in the page. They stay rows of the real `<table>`; one empty row above and one below stand for the rest.
- Heights are kept in a tree (`shared/offsets.js`), so one that turns out different costs a handful of steps in a list of any length.
- Past 15 million pixels the way is scaled, so two million rows scroll to the very end in every browser.
- Moving and editing are a module of their own (`cells.js`), loaded only by a table that asks for it.
- Every change, typed, pasted, cleared or taken back, goes through one check, one event and one `save`.

Measured in Firefox, 8 to 10 columns:

| | Before step C | Now |
|---|---|---|
| Draw 1,000 rows | 113 ms | 87 ms |
| Draw 100,000 rows | 131 ms, a page of 1,000 | 15 ms, all of them |
| Sort 100,000 rows | 120 ms | 48 ms |
| Search 100,000 rows, once they're all read | 318 ms the first time | 12 to 22 ms |
| Work for each frame while scrolling fast through 100,000 | – | 2 ms |

**Columns.** One definition (`definition.js`), written as `<forgo-column>`, in code, or worked out from the cells. Everything that differs
between kinds of values is in one file (`types.js`). What a column refuses is decided by the field it would be changed with, kept out of sight, so typing and
pasting can't disagree.

**Left for later:** more than one column that stays, a handle to drag values down, columns under a shared heading.
