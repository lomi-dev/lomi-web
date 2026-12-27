/** A recorded Lomi window: its first markup and the changes that follow, as written by scripts/app-window/record.mjs. */
export interface Recording { width: number; height: number; first: string; frames: [number, Op[]][] }
type Op = ['t', number[], string] | ['a', number[], string, string | null] | ['s', number[], number, number, string];

export function applyOps(root: Node, ops: Op[]): void {
  for (const op of ops) {
    const node = op[1].reduce<Node>((parent, index) => parent.childNodes[index], root);
    if (op[0] === 't') (node as Text).data = op[2];
    else if (op[0] === 'a') {
      const element = node as HTMLElement;
      if (op[3] === null) element.removeAttribute(op[2]); else element.setAttribute(op[2], op[3]);
      if (op[2] === 'value') (element as HTMLInputElement).value = op[3] ?? '';
      if (op[2] === 'checked') (element as HTMLInputElement).checked = op[3] !== null;
      if (op[2] === 'data-scroll') element.scrollTop = Number(op[3]);
    } else {
      const range = document.createRange();
      range.setStart(node, op[2]);
      range.setEnd(node, op[2] + op[3]);
      range.deleteContents();
      if (op[4]) range.insertNode(range.createContextualFragment(op[4]));
    }
  }
}
