// Source map and teaching notes in curriculum/field-studies.md.
window.fieldStudy = (() => {
  const lessons = [
    [
      'Hold a book flat below your eyes. Lift it without tilting it. Stop when the cover looks like a thin line.',
      'Lift a flat book to your eyes. When does its top disappear?',
      'Where is the top of the book when you see it edge-on?',
      ['Below eye level', 'At eye level', 'Above eye level'], 1,
      'Your eye is in the same plane as the cover. The horizon marks this height, even indoors.',
      'If you see the top, lift the book. If you see the underside, lower it.',
      'Sketch a room from memory. Draw a light horizon through a shelf that is level with your eyes.'
    ],
    [
      'Lay two pencils parallel on a table, pointing away from you. Look along the gap from just above the table.',
      'Point two pencils away from you like train tracks. Keep the gap even.',
      'What does the gap look like at the far end?',
      ['Narrower', 'Just as wide', 'Wider'], 0,
      'The real gap stays constant. In the drawing, both edges head toward the same point on the horizon.',
      'Compare the near gap with the far gap using one eye. Keep the pencils parallel.',
      'Draw a straight, level road with its vanishing point to the left. Extend both curbs lightly to check where they meet.'
    ],
    [
      'Face a box squarely. Hold it entirely above eye level with its base level. Predict which face comes into view, then lower it.',
      'Hold a small box above your eyes. Keep it level. Now lower it.',
      'The whole box is above the horizon. Which horizontal face is visible?',
      ['The top', 'Neither top nor bottom', 'The bottom'], 2,
      'Above the horizon you see the underside. Below it you see the top. The front stays rectangular when it faces you squarely.',
      'Imagine looking up at a high shelf. Which side could you touch from below?',
      'Draw two boxes facing you, one above and one below the horizon. Aim the depth edges at one point. Check which faces are visible.'
    ],
    [
      'Mark the centre of a rectangular card by crossing its diagonals. Turn it sideways a little and look with one eye.',
      'Draw an X from corner to corner on a card. Turn the card a little.',
      'How can you find the centre of a wall that goes away from you?',
      ['Halve the width on screen', 'Cross the two diagonals', 'Use the vanishing point'], 1,
      'The crossing still marks the centre as the wall turns. The farther half can look narrower.',
      'Watch the X as you turn the card. Its crossing stays on the same spot.',
      'Sketch a side wall. Draw its X lightly, then a vertical through the crossing. Place one window on each side.'
    ],
    [
      'Imagine a box with a symmetrical gable roof. Its front faces you and its level ridge runs parallel to a straight, level road.',
      'Imagine a house facing you. The long top of the roof points down a flat road.',
      'Which line goes toward the same vanishing point as the road?',
      ['The level roof ridge', 'The upright door frame', 'The sloping front roof edge'], 0,
      'The ridge and road run in the same direction. The two sloping edges meet at the front roof peak.',
      'Trace the road into the distance. Look for a roof line that runs in that direction.',
      'Draw your own house. Raise the peak above the front wall centre. Check the ridge against the road, then change the roof height and try again.'
    ]
  ];
  let previous;
  return (index, kid) => {
    const id = index + '-' + kid;
    if (id === previous) return;
    const host = document.getElementById('field-study');
    const [observe, simple, question, options, answer, why, hint, task] = lessons[index];
    host.innerHTML = '<summary>Field study · Look &amp; try</summary><p></p><strong></strong><div></div><p role="status"></p><p hidden></p>';
    host.open = false;
    const [intro, feedback, practice] = host.querySelectorAll('p');
    intro.textContent = kid ? simple : observe;
    host.querySelector('strong').textContent = question;
    practice.textContent = 'On paper · ' + task;
    options.forEach((option, n) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = option;
      button.onclick = () => {
        feedback.textContent = n === answer ? 'Yes. ' + why : 'Try again. ' + hint;
        practice.hidden = n !== answer;
      };
      host.querySelector('div').append(button);
    });
    previous = id;
  };
})();
