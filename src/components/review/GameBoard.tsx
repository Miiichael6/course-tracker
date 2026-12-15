import type { Exercise } from "../../utils/review/exercises";
import CategorizeGame from "./games/CategorizeGame";
import ChoiceGame from "./games/ChoiceGame";
import ExplainGame from "./games/ExplainGame";
import FindBugGame from "./games/FindBugGame";
import FlashcardsGame from "./games/FlashcardsGame";
import type { GameProps } from "./games/gameProps";
import MatchGame from "./games/MatchGame";
import OrderGame from "./games/OrderGame";
import TypedGame from "./games/TypedGame";
import WordBankGame from "./games/WordBankGame";

/** The minigame of each kind of exercise. */
export default function GameBoard({ exercise, ...rest }: GameProps<Exercise>) {
  switch (exercise.kind) {
    case "choice":
      return <ChoiceGame exercise={exercise} {...rest} />;
    case "word-bank":
      return <WordBankGame exercise={exercise} {...rest} />;
    case "typed":
      return <TypedGame exercise={exercise} {...rest} />;
    case "match":
      return <MatchGame exercise={exercise} {...rest} />;
    case "order":
      return <OrderGame exercise={exercise} {...rest} />;
    case "categorize":
      return <CategorizeGame exercise={exercise} {...rest} />;
    case "find-bug":
      return <FindBugGame exercise={exercise} {...rest} />;
    case "flashcards":
      return <FlashcardsGame exercise={exercise} {...rest} />;
    case "explain":
      return <ExplainGame exercise={exercise} {...rest} />;
  }
}
