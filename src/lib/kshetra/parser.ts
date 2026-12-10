// Kshetra's expression parser, ported from its C++: the text is split into tokens, put into reverse Polish
// notation with the shunting-yard algorithm, then evaluated for each point. It knows x, y, numbers, pi,
// sin, cos, tan, + - * / ^ and brackets, the same as the original's text fields.

type Tok = { t: 'num'; v: number } | { t: 'var'; v: 'x' | 'y' } | { t: 'fn'; v: 'sin' | 'cos' | 'tan' } | { t: 'op'; v: string } | { t: '(' } | { t: ')' };

const PREC: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2, neg: 3, '^': 4 };
const RIGHT = new Set(['^', 'neg']);

function tokenize(s: string): Tok[] | null {
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i]!;
    if (c === ' ') { i++; continue; }
    const num = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
    if (num && s[i + num[1]!.length] === '.') return null;   // 2..3 or 1.2.3
    if (num) { out.push({ t: 'num', v: parseFloat(num[1]!) }); i += num[1]!.length; continue; }
    const word = /^(sin|cos|tan|pi|x|y)/.exec(s.slice(i));
    if (word) {
      const w = word[1]!;
      if (w === 'pi') out.push({ t: 'num', v: Math.PI });
      else if (w === 'x' || w === 'y') out.push({ t: 'var', v: w });
      else out.push({ t: 'fn', v: w as 'sin' | 'cos' | 'tan' });
      i += w.length; continue;
    }
    if ('+-*/^'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; }
    if (c === '(') { out.push({ t: '(' }); i++; continue; }
    if (c === ')') { out.push({ t: ')' }); i++; continue; }
    return null;
  }
  // a minus where no value came before it is a negative sign; a value right before a value or a bracket multiplies
  const res: Tok[] = [];
  for (const tk of out) {
    const prev = res[res.length - 1];
    const prevIsValue = prev && (prev.t === 'num' || prev.t === 'var' || prev.t === ')');
    if (tk.t === 'op' && tk.v === '-' && !prevIsValue) { res.push({ t: 'op', v: 'neg' }); continue; }
    if (tk.t === 'op' && tk.v === '+' && !prevIsValue) continue;
    if (prevIsValue && (tk.t === 'num' || tk.t === 'var' || tk.t === 'fn' || tk.t === '(')) res.push({ t: 'op', v: '*' });
    res.push(tk);
  }
  return res;
}

function toRPN(toks: Tok[]): Tok[] | null {
  const out: Tok[] = [], stack: Tok[] = [];
  for (const tk of toks) {
    if (tk.t === 'num' || tk.t === 'var') out.push(tk);
    else if (tk.t === 'fn' || tk.t === '(') stack.push(tk);
    else if (tk.t === 'op') {
      while (stack.length) {
        const top = stack[stack.length - 1]!;
        if (top.t === 'fn') { out.push(stack.pop()!); continue; }
        if (top.t !== 'op') break;
        const a = PREC[top.v]!, b = PREC[tk.v]!;
        if (a > b || (a === b && !RIGHT.has(tk.v))) out.push(stack.pop()!); else break;
      }
      stack.push(tk);
    } else {
      while (stack.length && stack[stack.length - 1]!.t !== '(') out.push(stack.pop()!);
      if (!stack.length) return null;          // a closing bracket with no opening one
      stack.pop();
      if (stack.length && stack[stack.length - 1]!.t === 'fn') out.push(stack.pop()!);
    }
  }
  while (stack.length) { const tk = stack.pop()!; if (tk.t === '(') return null; out.push(tk); }
  return out;
}

export type Fn = (x: number, y: number) => number;

/** the expression as a function of x and y, or null when it does not parse */
export function parse(src: string): Fn | null {
  const text = src.trim() || '0';
  const toks = tokenize(text.toLowerCase());
  if (!toks) return null;
  const rpn = toRPN(toks);
  if (!rpn) return null;
  // check the shape once, so evaluation never fails half way
  let depth = 0;
  for (const tk of rpn) {
    if (tk.t === 'num' || tk.t === 'var') depth++;
    else if (tk.t === 'fn' || (tk.t === 'op' && tk.v === 'neg')) { if (depth < 1) return null; }
    else if (tk.t === 'op') { if (depth < 2) return null; depth--; }
  }
  if (depth !== 1) return null;
  return (x, y) => {
    const st: number[] = [];
    for (const tk of rpn) {
      if (tk.t === 'num') st.push(tk.v);
      else if (tk.t === 'var') st.push(tk.v === 'x' ? x : y);
      else if (tk.t === 'fn') st.push(Math[tk.v](st.pop()!));
      else if (tk.t === 'op') {
        if (tk.v === 'neg') { st.push(-st.pop()!); continue; }
        const b = st.pop()!, a = st.pop()!;
        st.push(tk.v === '+' ? a + b : tk.v === '-' ? a - b : tk.v === '*' ? a * b : tk.v === '/' ? a / b : Math.pow(a, b));
      }
    }
    return st[0]!;
  };
}
