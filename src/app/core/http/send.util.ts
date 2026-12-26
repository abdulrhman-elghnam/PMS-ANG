import type { Signal, WritableSignal } from '@angular/core';
import type { FieldTree, FormOptions, ValidationError } from '@angular/forms/signals';
import type { Text } from '../language/english';
import { type Problem, problemOf, ruleText } from './problem.util';

export function sending<T>(
  problem: WritableSignal<Problem | undefined>,
  text: Signal<Text>,
  work: () => Promise<unknown>,
): FormOptions<T> {
  return {
    submission: {
      action: async (fields) => {
        problem.set(undefined);
        try {
          await work();
          return undefined;
        } catch (error) {
          const failure = problemOf(error, text());
          const found = fieldErrors(fields, failure, text());
          if (found.length) found[0].fieldTree().focusBoundControl();
          else problem.set(failure);
          return found;
        }
      },
      onInvalid: focusFirstError,
    },
  };
}

function focusFirstError(fields: FieldTree<unknown>) {
  fields().errorSummary()[0]?.fieldTree().focusBoundControl();
}

function fieldErrors<T>(
  fields: FieldTree<T>,
  problem: Problem,
  text: Text,
): ValidationError.WithFieldTree[] {
  const known = fields as unknown as Record<string, FieldTree<unknown> | undefined>;
  return Object.entries(problem.fields).flatMap(([name, rule]) => {
    const fieldTree = known[name];
    return fieldTree ? [{ fieldTree, kind: 'server', message: ruleText(name, rule, text) }] : [];
  });
}
