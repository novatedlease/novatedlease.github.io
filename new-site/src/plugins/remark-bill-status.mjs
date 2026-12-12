import { visit } from 'unist-util-visit';
import { billStatus } from '../data/policy-status.mjs';

// :billstatus becomes the shared sentence on the EV FBT wind-back bill's status.
export function remarkBillStatus() {
  return (tree) => {
    visit(tree, 'textDirective', (node, index, parent) => {
      if (node.name !== 'billstatus' || !parent) return;
      parent.children.splice(index, 1, { type: 'text', value: billStatus });
    });
  };
}
