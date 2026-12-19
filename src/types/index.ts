export type Language = 'en' | 'my';

export type StickerStyle =
  | 'meme-reaction'
  | 'burmese-slang'
  | 'funny-animal'
  | 'emoji-3d'
  | 'photo-realistic'
  | 'soft-aesthetic'
  | 'neon-cyber-anime'
  | 'anime'
  | 'soft-anime-film'
  | 'manga'
  | 'couple-aesthetic'
  | 'retro-film'
  | 'dark-aesthetic'
  | '3d-glossy'
  | 'pixel'
  | 'watercolor'
  | 'oil-painting'
  | 'clay-3d'
  | 'holographic'
  | 'graffiti'
  | 'vintage-poster'
  | 'minimal-line'
  | 'tattoo-blackwork'
  | 'flat-cartoon'
  | 'esports-gaming'
  | 'cyberpunk'
  | 'cyber-y2k'
  | 'fantasy-dragon'
  | 'superhero-comic';

export type StickerEmotion = 
  | 'joy'
  | 'cool'
  | 'love'
  | 'laughing'
  | 'shocked'
  | 'angry'
  | 'thinking'
  | 'thumbsup'
  | 'party'
  | 'crying';

export type StickerCategory = 
  | 'all'
  | 'myanmar'
  | 'romance'
  | 'anime'
  | 'memes'
  | 'animals'
  | 'gaming'
  | 'glamour'
  | 'food';

export interface StickerItem {
  id: string;
  title: string;
  prompt: string;
  style: StickerStyle;
  emotion: StickerEmotion;
  category?: StickerCategory;
  isVip?: boolean;
  priceMMK?: number;
  imageUrl: string;
  svgData?: string;
  captionText: string;
  captionPosition: 'top' | 'bottom' | 'center' | 'none';
  captionColor: string;
  captionBgColor: string;
  outlineWidth: number;
  outlineColor: string;
  hasShadow: boolean;
  createdAt: number;
}

export interface StickerPack {
  id: string;
  title: string;
  author: string;
  description: string;
  stickers: StickerItem[];
  coverStickerId?: string;
  createdAt: number;
  category?: StickerCategory;
  isVip?: boolean;
  priceMMK?: number;
  downloads?: number;
}

export type AnimationEffect = 
  | 'none'
  | 'bounce'
  | 'pulse'
  | 'spin'
  | 'wiggle'
  | 'shake'
  | 'zoom'
  | 'rainbow';

export interface GifFrame {
  id: string;
  imageUrl: string;
  delayMs: number;
  label?: string;
}

export interface GifProject {
  id: string;
  title: string;
  frames: GifFrame[];
  fps: number;
  width: number;
  height: number;
  effect: AnimationEffect;
  loopMode: 'infinite' | 'once' | 'ping-pong';
  caption: string;
}



export interface PaymentSubmission {
  id: string;
  planId: string;
  method: 'wave' | 'aya' | 'kpay';
  phoneNumber: string;
  transactionId: string;
  amountMMK: number;
  slipImage?: string;
  status: 'approved' | 'pending';
  timestamp: number;
}
