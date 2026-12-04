# OWASP File Upload Cheat Sheet
Source: https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html
Retrieved: 2026-12-04
Applies to: OWASP Cheat Sheet Series, the live version on the retrieval date (the page has no version number)

## Key points
- Use defence in depth: "no one technique is enough to secure the service."
- **Allowlist the types you need.** Allow only the extensions and types the business needs, and choose the "least harmful" and "lowest risk" ones. A blocklist alone is weak protection.
- **Content-Type cannot be trusted.** The client sets it, so it is "trivial to spoof". It still helps catch honest mistakes, so use it only as a quick first check.
- **Signature (magic-byte) checks:** check the file signature together with the content-type, but "This should not be used on its own, as bypassing it is pretty common and easy."
- **File names:** generate the stored name if you can. If you must use the user's name, limit its length and allowed characters, and remember that file names are a client-side XSS vector.
- **File size limits:** if files are extracted or processed, apply the size limit to the decompressed result as well. The sheet's threat list names ZIP bombs and XML bombs, so the size on disk is not the size in memory.
- **Images:** "decode and re-encode to an allowed image format", removing unnecessary metadata. Re-encoding "does not guarantee that all malicious content is removed", and the decoder itself is handling untrusted input, so keep it up to date and set resource limits.
- The threat list includes "Client-side active content (XSS, CSRF, etc.)" and "Exploit vulnerabilities in the file parser".
- "Ensure that any libraries used are securely configured and kept up to date."

## What this means for SuperResolution
- Nothing is uploaded to a server. The upload threats that remain are in the browser: decoder exploits, decompression bombs (memory exhaustion or a tab crash), and XSS through the file name or through active content such as SVG.
- Use an allowlist: PNG, JPEG, WebP, and GIF (first frame only). Check `file.type` first (cheap, spoofable), then the magic bytes, then a real decode with `createImageBitmap` inside try/catch. The decode is the check that counts. The magic-byte check is never the only one.
- Reject SVG outright. It is active content, so it is not a "least harmful" type.
- Apply the pixel cap (25 MP) to the decoded dimensions, not to the file size. If possible, also apply it to the header dimensions before decoding, so the size limit covers the decompressed result as the sheet advises.
- Show file names only with `textContent`. Build the export name from a sanitised stem (`<stem>_enhanced_<scale>x.<ext>`).
- Server-side items (antivirus, storage location, authentication, CSRF) do not apply to a static Space. Say so in reviews instead of silently skipping them.
