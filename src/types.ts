export type UILanguage = 'uz' | 'ru' | 'en';

export type InputMethod = 'youtube' | 'file' | 'mic' | 'text' | 'social';

export type AppView = 'finder' | 'translate' | 'history' | 'favorites';

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export interface SongCandidate {
  title: string;
  artist: string;
  confidence: ConfidenceLevel;
}

export interface SimilarSong {
  title: string;
  artist: string;
}

export interface GroundingSource {
  url: string;
  title?: string;
}

export interface SongIdentificationResult {
  found: boolean;
  title: string;
  artist: string;
  album: string;
  year: string;
  confidence: ConfidenceLevel;
  youtubeUrl: string;
  reasoning: string;
  alternatives: SongCandidate[];
  similarSongs: SimilarSong[];
  themeSummary: string;
  groundingSources?: GroundingSource[];
}

export interface SavedSongEntry {
  id: string;
  title: string;
  artist: string;
  album: string;
  year: string;
  confidence: ConfidenceLevel;
  youtubeUrl: string;
  reasoning: string;
  themeSummary: string;
  similarSongs: SimilarSong[];
  alternatives: SongCandidate[];
  inputMethod: InputMethod;
  createdAt: string;
  isFavorite: boolean;
}

export interface RefineOptions {
  startTime?: string;
  lyricsHint?: string;
  genre?: string;
  songLanguage?: string;
}

export interface IdentifyMeta {
  method: Exclude<InputMethod, 'social'>;
  youtubeUrl?: string;
  startTime?: string;
  textQuery?: string;
  file?: File;
  refine?: RefineOptions;
}
