export type Gender = 'Female' | 'Male' | 'Neutral';
export type TileState = 'exact' | 'near' | 'miss';

export type RawCharacter = {
  nombre: string;
  pelicula: string;
  peliculas: string[];
  rol: string;
  estatus: string;
  especialidad: string;
  género: string;
  color_pelo: string;
  altura: string;
  equipo: string;
  ocupacion: string;
  emojis?: string[];
};

export type RawMovie = {
  title: string;
  year?: number;
  characters: RawCharacter[];
};

export type RawDataset = {
  scope: unknown;
  movies: RawMovie[];
};

export type DisneyCharacter = {
  id: string;
  name: string;
  movie: string;
  movies: string[];
  role: string;
  status: string;
  specialty: string;
  gender: Gender;
  hairColor: string;
  height: string;
  team: string;
  occupation: string;
  imageFile: string;
  emojis: string[];
  silhouettePath?: string;
};

export type ComparisonTile = {
  key: string;
  label: string;
  value: string;
  state: TileState;
  hint?: string;
  character?: DisneyCharacter;
};

// En tu archivo types.ts (o al principio de MelodyTester.tsx)
export interface AudioClue {
  attempt: number;
  start_time: number;
  end_time: number;
}

export interface DisneyMelody {
  id: string;
  day_number?: number;
  metadata: {
    titles: { en_US: string; es_ES?: string; es_LA?: string };
    movies: { en_US: string; es_ES?: string; es_LA?: string };
    release_year?: number;
    spotify_url?: string;
  };
  search_aliases: string[];
  gameplay: {
    text_clues: string[];
    audio_source: {
      url: string;
      is_local: boolean;
      clues: AudioClue[];
    };
  };
}