const paragraph=/<p>([^<>]*)<\/p>/gi;

// This first exercise understands plain paragraphs only.
// It never inserts the learner's input as HTML.
export function checkParagraphs(source){
  const blocks=[...source.matchAll(paragraph)].map(match=>match[1].trim());
  const extra=source.replace(paragraph,'').trim();
  if(!source.trim())return {blocks,message:'Wpisz dwa akapity. Zacznij pierwszy od <p>, a skończ na </p>.',correct:false};
  if(extra)return {blocks,message:'Użyj tylko par <p> i </p>. Sprawdź ukośnik w znaczniku zamykającym i tekst poza akapitami.',correct:false};
  if(blocks.length!==2)return {blocks,message:'Potrzebujesz dokładnie dwóch akapitów, każdy w osobnej parze <p> i </p>.',correct:false};
  if(blocks.some(text=>!text))return {blocks,message:'W każdym akapicie wpisz własne zdanie między znacznikami.',correct:false};
  if(blocks[0]===blocks[1])return {blocks,message:'Akapity są poprawne. Zmień drugie zdanie, żeby przećwiczyć aktualizowanie strony.',correct:false};
  return {blocks,message:'Gotowe: dwa niepuste akapity. Zmień jeszcze raz drugie zdanie i zobacz, jak zmienia się podgląd.',correct:true};
}
