Version 19 label spacing correction
- Keeps address font size fixed (no shrinking).
- Adds more vertical breathing room between wrapped address lines.
- Positions mobile number immediately after the address block with a small gap, removing the unused blank row.
- Corrects mobile-prefix cleanup so MOBILE NO / MOBILE / PHONE / CONTACT prefixes are stripped from the value before rendering.
- Retains the original supplied label artwork and existing app features.

Before replacing the live GitHub Pages files, export a CSV backup. Upload the contents of this folder to the repository root. Refresh Safari; if the old cached app remains, close and reopen Safari or use a private tab.

Label line alignment fix
- Address is now split across the three printed ADDRESS rules (first line starts after "ADDRESS:", the next two start at the left edge), with each line sitting just above its rule instead of on it.
- Mobile number is fixed on the MOBILE NO rule instead of following the address block.
- Address lines are dynamic: up to three lines use the label's printed rules. A longer address gets as many extra rules as it needs, evenly spaced, and the MOBILE NO row moves down below them (all inside the white "To" panel). Normal size fits about six address lines; only a longer address than that is made slightly smaller.
- Name, address and mobile values print about 23% larger (32 px on the 853 px label instead of 26 px), closer to the printed headings.
- Each value sits a small, fixed gap above its printed rule so letter tails (g, j, p, y, commas) never touch the line, in the preview, print and PDF.
- The text position is measured on each device, so it stays correct whatever font the phone or browser uses.

Order status fix
- "Save status" now closes the dialog and saves the new status. Before, refreshing Reports hit a missing "sizes" chart box, threw an error, and left the dialog open.
- Report charts now skip a missing chart box instead of stopping the page code.
- Service worker cache name changed so phones download these fixes instead of the old cached files.
