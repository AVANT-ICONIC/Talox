# AutoDialogHandler dialog page lifecycle

`AutoDialogHandler.install(page)` attaches one dialog listener and one owned `close` cleanup callback per page.

- Automatic release: when a page emits `close`, the handler removes both callbacks and deletes the page from bookkeeping. Closed tabs do not stay retained for the session.
- Sibling isolation: cleanup only affects the closed page; other installed pages keep their listeners and continue handling dialogs.
- `dispose()`: detaches dialog and close callbacks from every remaining installed page and clears bookkeeping. It is safe to call more than once.
- Repeated `install(page)`: ignored for an already-installed page, so listeners are not duplicated.

Accept/dismiss policy, handled counters, and dialog records are unchanged.
