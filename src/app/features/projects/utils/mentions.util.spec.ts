import { person } from '../testing/test-data';
import { askedFor, mentionsIn, peopleFor } from './mentions.util';

describe('mentions', () => {
  const [omar, omarNasser, sara] = ['Omar', 'Omar Nasser', 'Sara Adel'].map(person);

  it('are asked for by an @ at the start of a word', () => {
    expect(askedFor('Hello @om')).toBe('om');
    expect(askedFor('@')).toBe('');
    expect(askedFor('(@سا')).toBe('سا');
    expect(askedFor('sara@example')).toBeUndefined();
    expect(askedFor('@Sara look')).toBeUndefined();
  });

  it('offer people by the start of any of their names', () => {
    expect(peopleFor('nas', [omar, omarNasser, sara])).toEqual([omarNasser]);
    expect(peopleFor('', [omar, omarNasser, sara])).toHaveLength(3);
    expect(peopleFor('dar', [omar, omarNasser, sara])).toEqual([]);
  });

  it('are found in the text, the longest name first', () => {
    const people = [omar, omarNasser, sara];

    expect(mentionsIn('@Omar Nasser, can you look?', people)).toEqual([omarNasser.id]);
    expect(mentionsIn('@Sara Adel and @Omar', people)).toEqual([sara.id, omar.id]);
    expect(mentionsIn('Omar Nasser', people)).toEqual([]);
  });
});
