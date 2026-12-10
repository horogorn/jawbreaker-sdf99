export const TEACHING_CHARTS = {
  hands: {
    bpm: 96,
    bars: 24,
    segments: {
      intro: [0, 4],
      practice: [4, 16],
      test: [16, 24]
    },
    intro: ['L . L .', 'L . L .', 'R . R .', 'R . R .'],
    practice: ['L . R .', 'R . L .', 'L L R R', 'L R L R'],
    test: ['L R L R', 'L L R R', 'R L L R', 'R R L L', 'L R . L', 'R L . R', 'L L R R', 'L R L R']
  },
  head: {
    bpm: 100,
    bars: 26,
    segments: {
      intro: [0, 6],
      practice: [6, 18],
      test: [18, 26]
    },
    intro: ['M . M .', 'M . M .', 'B . B .', 'B . B .', 'T . T .', 'T . T .'],
    practiceReps: [
      ['M . M .', 'M . T .', 'T T B B', 'B B M M'],
      ['M . T .', 'M . B .', 'T T B B', 'B M T M'],
      ['M T M T', 'T . B .', 'B M T M', 'M . B .']
    ],
    test: ['M T M B', 'T T B B', 'B M T M', 'T . B .', 'M L T R', 'B R M L', 'T B T B', 'B M T M']
  },
  hazards: {
    bpm: 104,
    bars: 34,
    segments: {
      introA: [0, 4],
      practiceA: [4, 12],
      introB: [12, 18],
      practiceB: [18, 26],
      test: [26, 34]
    },
    introA: ['M~2 - . .', 'M~2 - . .', 'T~2 - . .', 'B~2 - . .'],
    practiceA: ['M~2 - . T', 'T~2 - . M', 'B~1.5 - . M', 'M~2 - . B'],
    introB: ['L! . . .', 'R! . . .', '. L! . .', '. . R! .', 'M . M!+T .', 'T . T!+B .'],
    practiceB: ['L! . R .', 'R! . L .', 'M . M!+T .', 'T . T!+B L!'],
    test: ['M~2 - . L!', 'T . T!+B .', 'B~2 R! . .', 'M . M!+T L!', 'T~2 - . R!', 'B . B!+M L!', 'M~2 R! . T', 'T . . R!']
  }
};

export function getTeachingBars(stage) {
  const chart = TEACHING_CHARTS[stage];
  if (!chart) return [];
  return Object.keys(chart)
    .filter(key => ['intro', 'practice', 'test', 'introA', 'practiceA', 'introB', 'practiceB'].includes(key))
    .flatMap(key => chart[key].map(bar => ({ key, slots: bar.trim().split(/\s+/) })));
}
