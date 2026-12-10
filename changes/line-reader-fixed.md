The agent output stream no longer breaks a JSON line on U+2028, U+2029 or a lone carriage return, and keeps multi-byte characters that arrive split across chunks.
