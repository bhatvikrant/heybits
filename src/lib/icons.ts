import { Apple, Bed, Bike, BookOpen, Brain, BrushCleaning, CandyOff, Code, Coffee, Droplet, Dumbbell, Footprints, GlassWater, Heart, Languages, Leaf, Music, Palette, PawPrint, PenLine, Phone, Pill, Smartphone, Sprout, Sun, Target, Users, Utensils, Wallet, type LucideIcon } from "lucide-react";

/** A habit's picture, by the name it is stored under. */
export const HABIT_ICONS: Record<string, { icon: LucideIcon; label: string; words?: RegExp }> = {
  dumbbell: { icon: Dumbbell, label: "Dumbbell", words: /\b(gym|work ?out|exercise|train|lift|strength|push.?ups?|yoga|stretch)/i },
  book: { icon: BookOpen, label: "Book", words: /\b(read|book|study|learn|course|pages?)/i },
  water: { icon: GlassWater, label: "Glass of water", words: /\b(water|drink|hydrat)/i },
  footprints: { icon: Footprints, label: "Footprints", words: /\b(walk|steps|run|jog|hike)/i },
  brain: { icon: Brain, label: "Brain", words: /\b(meditat|mindful|breath|think|focus)/i },
  pen: { icon: PenLine, label: "Pen", words: /\b(journal|write|writing|diary|plan)/i },
  bed: { icon: Bed, label: "Bed", words: /\b(sleep|bed|nap|wake)/i },
  sun: { icon: Sun, label: "Sun", words: /\b(sun|morning|early|outside)/i },
  apple: { icon: Apple, label: "Apple", words: /\b(fruit|healthy|diet|protein|vegetables?|veg)/i },
  utensils: { icon: Utensils, label: "Fork and knife", words: /\b(eat|cook|meal|lunch|dinner|breakfast|food)/i },
  nosugar: { icon: CandyOff, label: "No sweets", words: /\b(sugar|sweets?|junk|snack)/i },
  phoneoff: { icon: Smartphone, label: "Mobile", words: /\b(screen|scroll|social media|instagram|phone)/i },
  pill: { icon: Pill, label: "Pill", words: /\b(vitamins?|medicine|meds|supplements?|pills?|creatine)/i },
  droplet: { icon: Droplet, label: "Drop", words: /\b(skin|shower|sunscreen|floss|teeth|brush)/i },
  code: { icon: Code, label: "Code", words: /\b(code|coding|program|build|leetcode)/i },
  languages: { icon: Languages, label: "Languages", words: /\b(language|duolingo|spanish|french|german|hindi|japanese)/i },
  music: { icon: Music, label: "Music", words: /\b(music|guitar|piano|sing|practi[cs]e)/i },
  palette: { icon: Palette, label: "Palette", words: /\b(draw|paint|art|design)/i },
  call: { icon: Phone, label: "Telephone", words: /\b(call)/i },
  users: { icon: Users, label: "People", words: /\b(friends?|family|parents|kids|mum|mom|dad)/i },
  heart: { icon: Heart, label: "Heart", words: /\b(gratitude|grateful|love|pray)/i },
  wallet: { icon: Wallet, label: "Wallet", words: /\b(money|spend|budget|expenses?|save)/i },
  tidy: { icon: BrushCleaning, label: "Brush", words: /\b(clean|tidy|laundry|dishes|declutter)/i },
  bike: { icon: Bike, label: "Bicycle", words: /\b(cycl|bike)/i },
  paw: { icon: PawPrint, label: "Paw", words: /\b(dog|cat|pet)/i },
  coffee: { icon: Coffee, label: "Coffee", words: /\b(coffee|tea|caffeine|alcohol)/i },
  leaf: { icon: Leaf, label: "Leaf", words: /\b(plants?|garden|nature)/i },
  target: { icon: Target, label: "Target", words: /\b(goal|deep work|work)\b/i },
  sprout: { icon: Sprout, label: "Sprout" },
};
export const habitIcon = (key: string): LucideIcon => (Object.hasOwn(HABIT_ICONS, key) ? HABIT_ICONS[key] : HABIT_ICONS.sprout).icon;
export const guessIcon = (name: string): string => Object.entries(HABIT_ICONS).find(([, v]) => v.words?.test(name))?.[0] ?? "sprout";
