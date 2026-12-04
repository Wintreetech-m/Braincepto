type Instructions = readonly [
  goal: string,
  steps: readonly string[],
  example: string,
];

export const instructions: Record<string, Instructions> = {
  "water-works": [
    "Connect the inlet to the drain with a continuous path of pipes.",
    [
      "Read the inlet and drain numbers above the board. Identify those two tiles by their gold dots.",
      "Tap or click a tile to rotate it. Line up the open ends of neighboring pipes.",
      "Follow the cyan pipes to find where the water stops, then turn the next tile. Reach the drain to finish.",
    ],
    "If water reaches a tile from its left, rotate that tile until an open end faces left. Then match its other opening to the next pipe.",
  ],
  "second-sense": [
    "Stop the timer as close to the displayed duration as you can.",
    [
      "Read the target in seconds before selecting Begin estimate.",
      "Count the seconds in your head. The estimate starts when you press Begin estimate.",
      "Select Stop when you think the target time has passed. Compare your result with the target.",
    ],
    "For a 5-second target, stopping at 5.20 seconds puts you 0.20 seconds over.",
  ],
  "memory-vault": [
    "Find every pair of identical symbols.",
    [
      "Select a face-down tile to reveal its symbol, then select another one.",
      "Matching tiles stay visible. A mismatched pair flips back after a short delay.",
      "Remember where each symbol was and use that information to find the remaining pairs.",
    ],
    "If you saw a diamond in tile 2 and later reveal another in tile 7, select those two tiles together.",
  ],
  "eye-measure": [
    "Place a marker as close as possible to the polygon’s center.",
    [
      "Look at the full outline and estimate where the shape’s area is centered.",
      "Tap or click once at your estimated center to submit.",
      "Compare your gold marker with the cyan marker that shows the calculated center.",
    ],
    "If the shape has a large bulge on its left, its center may be left of the midpoint of its widest span.",
  ],
  "number-nest": [
    "Sort the whole board from smallest to largest, reading across each row.",
    [
      "Tap or click a number to select its tile.",
      "Select another tile to swap the two numbers.",
      "Work left to right and top to bottom until every number is in order.",
    ],
    "A 3×3 board ends with 1, 2, 3 on the first row, 4, 5, 6 on the second, and 7, 8, 9 on the third.",
  ],
  "perfect-pour": [
    "Fill the vessel as close as possible to the target percentage.",
    [
      "Read the percentage printed above the vessel.",
      "Hold the Hold to pour button with your pointer or finger. With the button focused, you can hold Space instead.",
      "Release when the liquid looks close to the target. Releasing submits your estimate.",
    ],
    "For a 60% target, aim for a liquid level a little above halfway up the vessel.",
  ],
  "crowd-count": [
    "Estimate how many dots were shown before they disappeared.",
    [
      "Look at the whole screen as soon as the dots appear.",
      "Use small groups or areas of the screen to estimate the total.",
      "Enter your estimate in How many dots? and select Check answer to reveal the actual count.",
    ],
    "If you saw about 4 dots in each of three clusters, 12 is a reasonable estimate.",
  ],
  "hidden-change": [
    "Spot the one symbol that changes between two views of the board.",
    [
      "Study the original grid and make a mental note of each row.",
      "Wait for the changed board to appear. Compare the symbols with what you remember.",
      "Select the position where a symbol changed to submit your answer.",
    ],
    "If the top-right tile first showed a triangle and now shows a circle, select that top-right tile.",
  ],
  "safe-passage": [
    "Move your marker to the destination while avoiding the moving diamonds.",
    [
      "Start at the filled circle and locate the outlined destination at the bottom right.",
      "Tap an adjacent square, swipe, or focus the board and use the arrow keys. Move one square at a time without going diagonally.",
      "Check the diamonds after every move. Landing on a diamond sends you back to the start.",
    ],
    "Try advancing down the left edge, then moving across the bottom toward the destination.",
  ],
  "size-wise": [
    "Arrange the circles by size, starting with the smallest.",
    [
      "Compare the circles themselves inside the tiles.",
      "Select two tiles to swap the circles in them.",
      "Continue from left to right and top to bottom until every circle is in ascending order.",
    ],
    "If the smallest circle is in the second tile, select it and then select the first tile.",
  ],
  "reverse-recall": [
    "Repeat each displayed sequence backward.",
    [
      "Watch and memorize the symbols while they are visible.",
      "When they disappear, tap the last symbol you saw first, then work backward.",
      "A correct first sequence starts a second sequence. Complete both to finish.",
    ],
    "If you see star, circle, triangle, enter triangle, circle, star.",
  ],
  "equal-cut": [
    "Draw a line that divides the polygon into two nearly equal areas.",
    [
      "Look at how the shape’s area is distributed on either side of your planned line.",
      "Press at the start of the line and drag across the polygon with your mouse or finger.",
      "Release to submit. Compare the two area percentages shown after the cut.",
    ],
    "If one side looks larger, imagine moving the dividing line toward that side before you draw it.",
  ],
  "quick-count": [
    "Count only the symbol named above the grid.",
    [
      "Identify the target symbol at the top of the board.",
      "Scan one row at a time. Count every copy of the target and skip the other symbols.",
      "Enter the total in Matching symbols and select Check answer.",
    ],
    "If the target is a star and you count 2 in the first row and 3 in later rows, submit 5.",
  ],
  "missing-piece": [
    "Choose the symbol that fills the gap in the repeating pattern.",
    [
      "Read the row around the question mark.",
      "Find the shortest group of symbols that repeats across the row.",
      "Pick the missing symbol from the four choices.",
    ],
    "In circle, triangle, star, circle, ?, star, the group repeats every three positions. Choose triangle.",
  ],
  "number-hunt": [
    "Find the exact target number in three consecutive rounds.",
    [
      "Read the bold target above the grid.",
      "Scan each row for an exact match and select that tile.",
      "Repeat with the new target after each correct answer. A wrong selection ends the attempt.",
    ],
    "If the target is 174, select 174 and skip 175, even if the numbers look similar at a glance.",
  ],
  "one-move": [
    "Put the row in ascending order by relocating one tile.",
    [
      "Identify which tile can move while the remaining tiles are already in the correct relative order.",
      "Select the tile you want to move.",
      "Select its destination. The intervening tiles shift into the space it leaves.",
    ],
    "For 3, 1, 2, select 3 and then select the third position. The result is 1, 2, 3.",
  ],
  "route-recall": [
    "Recreate the marker’s route in the same order.",
    [
      "Watch which squares the marker visits and remember the starting square.",
      "Wait until the marker disappears, then select the starting square.",
      "Select each subsequent square in order. A wrong square ends the attempt.",
    ],
    "If the marker visits top left, top middle, then top right, tap those three squares in that exact order.",
  ],
  "almost-twins": [
    "Find the only pair of identical designs.",
    [
      "Compare the angle of each square and the position of its dot.",
      "Select one design that looks like part of a pair.",
      "Select a different tile with the exact same rotation and dot position to submit.",
    ],
    "Two squares with the same tilt are still different if one dot sits farther to the left.",
  ],
  "next-move": [
    "Predict the next position as the marker wraps around the edge.",
    [
      "Look at the last three positions in the sequence.",
      "Work out how many positions the marker moves each turn. After the highest position, it wraps to 1.",
      "Move forward the same number of positions from the last number and select the result.",
    ],
    "With positions 1 through 5, the sequence 2, 4, 1 moves two spaces each time. The next position is 3.",
  ],
  "perfect-fit": [
    "Align the solid square with the dashed outline and match its size.",
    [
      "Tap or click the board to place the solid square near the outline’s center. Use the Horizontal and Vertical sliders to fine-tune it.",
      "Adjust the Size slider until the edges line up with the dashed square.",
      "Select Check alignment to see your accuracy.",
    ],
    "If the centers line up but the solid square extends past the dashed sides, move the Size slider toward its smaller end.",
  ],
  "weight-guess": [
    "Use both balance comparisons to identify the heaviest shape.",
    [
      "In each comparison, identify which shape is on the lower pan.",
      "Combine the comparisons into a heaviest-to-lightest order.",
      "Select the heaviest symbol from the answer choices.",
    ],
    "If star is heavier than circle and circle is heavier than triangle, select star.",
  ],
  "flash-find": [
    "Select every square that briefly displayed a mark.",
    [
      "Watch the grid as the stars appear.",
      "Remember the starred positions by row and column before the stars disappear.",
      "Tap every previously marked square in any order. A wrong square ends the attempt.",
    ],
    "If you saw stars in the top-left and middle-right squares, tap those two squares after the grid clears.",
  ],
  "color-sense": [
    "Identify the one tile that differs from the rest.",
    [
      "Scan the board for a tile with a slightly different shade.",
      "For a symbol-based version, select Use patterns and look for the filled diamond among the outlines.",
      "Tap or click the odd tile to submit.",
    ],
    "In the pattern view, select ◈ among the ◇ tiles.",
  ],
  "piece-exchange": [
    "Reassemble the geometric illustration by swapping its fragments.",
    [
      "Look for matching edges, especially the diagonal line and the colored shapes.",
      "Select a fragment and then another tile to swap their positions.",
      "Keep matching edges until the diagonal and the other parts of the picture continue across tile boundaries.",
    ],
    "Place two tiles next to each other if the diagonal exits one tile at the same point where it enters the other.",
  ],
  "hidden-order": [
    "Find the next number in a sequence that increases by a constant amount.",
    [
      "Subtract the first number from the second to find the gap.",
      "Check that the next pair has the same gap.",
      "Add that gap to the last number and select your answer.",
    ],
    "In 4, 7, 10, 13, each number increases by 3. Select 16.",
  ],
};
