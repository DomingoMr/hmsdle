import type { DisneyCharacter, Gender, RawDataset } from '../types';

const genderMap: Record<string, Gender> = {
  Femenino: 'Female',
  Masculino: 'Male',
  Neutro: 'Neutral',
};

function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
function toFileName(value: string) {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

export function normalizeCharacters(dataset: RawDataset): DisneyCharacter[] {
  return dataset.movies.flatMap((movie) =>
    movie.characters.map((character) => {
      const imgPath = `${toFileName(character.pelicula)}/${toFileName(character.nombre)}.png`;

      
      return {
        id: `${slugify(character.nombre)}-${slugify(character.pelicula)}`,
        name: character.nombre,
        movie: character.pelicula,
        movies: character.peliculas ?? [character.pelicula],
        role: character.rol,
        status: character.estatus,
        specialty: character.especialidad,
        gender: genderMap[character['género']] ?? 'Neutral',
        hairColor: character.color_pelo,
        height: character.altura,
        team: character.equipo,
        occupation: character.ocupacion,
        imageFile: imgPath,
        emojis: character.emojis ?? [],
        silhouettePath: imgPath,
      };
    }),
  );
}
