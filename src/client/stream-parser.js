export class SseLineDecoder {
  constructor() {
    this.remainder = '';
  }

  _consumeLine(line) {
    const clean = line.endsWith('\r') ? line.slice(0, -1) : line;
    if (!clean || clean.startsWith(':')) return null;
    if (!clean.startsWith('data:')) return null;
    const payload = clean.slice(5).trimStart();
    if (!payload || payload === '[DONE]') return null;
    return payload;
  }

  push(chunk) {
    if (typeof chunk !== 'string' || !chunk) return [];
    this.remainder += chunk;
    const payloads = [];
    let nlIdx = this.remainder.indexOf('\n');
    while (nlIdx !== -1) {
      const line = this.remainder.slice(0, nlIdx);
      this.remainder = this.remainder.slice(nlIdx + 1);
      const item = this._consumeLine(line);
      if (item !== null) payloads.push(item);
      nlIdx = this.remainder.indexOf('\n');
    }
    return payloads;
  }

  flush() {
    if (!this.remainder) return [];
    const last = this.remainder;
    this.remainder = '';
    const item = this._consumeLine(last);
    return item !== null ? [item] : [];
  }
}

export class IncrementalTranslationScanner {
  constructor() {
    this.buffer = '';
    this.arrayStarted = false;
    this.ended = false;
    this.cursor = 0;
    this.objStart = -1;
    this.objDepth = 0;
    this.inString = false;
    this.escaped = false;
  }

  _tryStartArray() {
    let text = this.buffer;
    // Wait for closing </think> if a <think> prefix is present and still open
    const trimmedStart = text.trimStart();
    if (/^<th(?:i(?:n(?:k(?:>)?)?)?)?$/i.test(trimmedStart) && text.length < 32) {
      return false;
    }
    if (/^<think>/i.test(trimmedStart)) {
      const closeIdx = text.search(/<\/think>/i);
      if (closeIdx === -1) return false;
      text = text.slice(closeIdx + '</think>'.length);
      this.buffer = text;
    }

    // Match `"translations" : [` or bare leading `[` (ignoring optional ```json fence)
    const clean = text.replace(/^\s*```(?:json)?\s*/i, '');
    const propMatch = /"translations"\s*:\s*\[/.exec(text);
    if (propMatch) {
      this.cursor = propMatch.index + propMatch[0].length;
      this.arrayStarted = true;
      return true;
    }

    if (clean.startsWith('[')) {
      const bracketIdx = text.indexOf('[');
      if (bracketIdx !== -1) {
        this.cursor = bracketIdx + 1;
        this.arrayStarted = true;
        return true;
      }
    }

    return false;
  }

  push(delta) {
    if (this.ended || typeof delta !== 'string' || !delta) return [];
    this.buffer += delta;

    if (!this.arrayStarted && !this._tryStartArray()) {
      return [];
    }

    const out = [];
    const len = this.buffer.length;
    while (this.cursor < len && !this.ended) {
      const ch = this.buffer[this.cursor];
      this.cursor += 1;

      if (this.objStart === -1) {
        if (ch === '{') {
          this.objStart = this.cursor - 1;
          this.objDepth = 1;
          this.inString = false;
          this.escaped = false;
        } else if (ch === ']') {
          this.ended = true;
          break;
        }
        continue;
      }

      if (this.escaped) {
        this.escaped = false;
        continue;
      }

      if (ch === '\\' && this.inString) {
        this.escaped = true;
        continue;
      }

      if (ch === '"') {
        this.inString = !this.inString;
        continue;
      }

      if (this.inString) continue;

      if (ch === '{') {
        this.objDepth += 1;
      } else if (ch === '}') {
        this.objDepth -= 1;
        if (this.objDepth === 0) {
          const objSlice = this.buffer.slice(this.objStart, this.cursor);
          this.objStart = -1;
          try {
            const parsed = JSON.parse(objSlice);
            if (parsed && parsed.id !== undefined && typeof parsed.text === 'string') {
              out.push({ id: parsed.id, text: parsed.text });
            }
          } catch (_) {
            // Leave recovery to final whole-response parse if an object is malformed
          }
        }
      }
    }

    if (this.cursor > 8192 && this.objStart === -1) {
      this.buffer = this.buffer.slice(this.cursor);
      this.cursor = 0;
    }

    return out;
  }
}
