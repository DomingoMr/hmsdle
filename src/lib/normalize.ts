import type { DisneyCharacter, Gender, RawDataset } from '../types';

const genderMap: Record<string, Gender> = {
  Femenino: 'Female',
  Masculino: 'Male',
  Neutro: 'Neutral',
};

const roleMap: Record<string, string> = {
  Protagonista: 'Hero',
  Secundario: 'Supporting',
  Villano: 'Villain',
  Cameo: 'Cameo',
};

const statusMap: Record<string, string> = {
  Estudiante: 'Student',
  Profesorado: 'Faculty',
  Familiar: 'Family',
  'Dirección escolar': 'School Administration',
  'Personal de Lava Springs': 'Lava Springs Staff',
  Mascota: 'Pet',
  'Propietario del club': 'Club Owner',
  'Propietaria del club': 'Club Owner',
  'Personaje de la obra': 'Stage Character',
};

const specialtyMap: Record<string, string> = {
  'Baloncesto y canto': 'Basketball and singing',
  'Ciencias y canto': 'Science and singing',
  'Canto y actuación': 'Singing and acting',
  'Baile y coreografía': 'Dance and choreography',
  Baloncesto: 'Basketball',
  'Ciencias y liderazgo': 'Science and leadership',
  'Composición y piano': 'Composition and piano',
  Baile: 'Dance',
  'Teatro musical': 'Musical theater',
  'Entrenamiento deportivo': 'Sports coaching',
  'Apoyo familiar': 'Family support',
  'Gestión escolar': 'School management',
  Química: 'Chemistry',
  'Gestión empresarial': 'Business management',
  'Hospitalidad y gestión': 'Hospitality and management',
  'Organización y servicio': 'Organization and service',
  'Coros y baile': 'Choir and dance',
  Interpretación: 'Acting',
  'Apoyo deportivo': 'Sports support',
  Compañía: 'Companionship',
  'Comedia escénica': 'Stage comedy',
};

const hairColorMap: Record<string, string> = {
  Castaño: 'Brown',
  'Castaño claro': 'Light brown',
  'Castaño oscuro': 'Dark brown',
  Rubio: 'Blonde',
  'Rubio oscuro': 'Dark blonde',
  Negro: 'Black',
  Pelirrojo: 'Red',
  Canoso: 'Gray',
  'Blanco y marrón': 'White and brown',
  Desconocido: 'Unknown',
};

const heightMap: Record<string, string> = {
  'Muy baja': 'Very short',
  Baja: 'Short',
  Media: 'Medium',
  Alta: 'Tall',
  Desconocida: 'Unknown',
};

const teamMap: Record<string, string> = {
  'Wildcats / Drama Club': 'Wildcats / Drama Club',
  'Decatlón / Drama Club': 'Decathlon / Drama Club',
  'Drama Club / Lava Springs': 'Drama Club / Lava Springs',
  'Drama Club / Béisbol': 'Drama Club / Baseball',
  Decatlón: 'Decathlon',
  'Drama Club / Música': 'Drama Club / Music',
  Wildcats: 'Wildcats',
  'Decatlón / Cheerleaders': 'Decathlon / Cheerleaders',
  'Profesorado / Drama Club': 'Faculty / Drama Club',
  'Profesorado / Wildcats': 'Faculty / Wildcats',
  'Familia Bolton': 'Bolton Family',
  'Familia Montez': 'Montez Family',
  'Dirección de East High': 'East High Administration',
  Profesorado: 'Faculty',
  'Familia Danforth': 'Danforth Family',
  'Familia Evans / Lava Springs': 'Evans Family / Lava Springs',
  'Familia Evans': 'Evans Family',
  'Drama Club': 'Drama Club',
  'Lava Springs': 'Lava Springs',
  Sharpettes: 'Sharpettes',
  'Twinkle Towne': 'Twinkle Towne',
};

const occupationMap: Record<string, string> = {
  'Estudiante, capitán de baloncesto': 'Student, basketball captain',
  'Estudiante brillante': 'Top student',
  'Estudiante, estrella del teatro musical': 'Student, musical theater star',
  'Estudiante, bailarín y coreógrafo': 'Student, dancer and choreographer',
  'Estudiante, jugador de baloncesto': 'Student, basketball player',
  'Estudiante, líder académica': 'Student, academic leader',
  'Estudiante, compositora y pianista': 'Student, composer and pianist',
  'Estudiante, jugador de baloncesto y cocinero aficionado': 'Student, basketball player and amateur cook',
  Estudiante: 'Student',
  'Profesora de teatro': 'Theater teacher',
  'Entrenador de baloncesto': 'Basketball coach',
  'Madre de Troy': "Troy's mother",
  'Madre de Gabriella': "Gabriella's mother",
  'Director del instituto': 'School principal',
  'Profesora de química': 'Chemistry teacher',
  'Personaje ficticio de la obra escolar': 'Fictional character in school play',
  'Empresario, dueño de Lava Springs': 'Businessman, owner of Lava Springs',
  'Propietaria de Lava Springs': 'Owner of Lava Springs',
  'Gerente del club': 'Club manager',
  'Mascota de Sharpay': "Sharpay's pet",
  'Amiga y corista de Sharpay': "Sharpay's friend and backup singer",
  'Estudiante de intercambio y aspirante a estrella': 'Exchange student and aspiring star',
  'Estudiante y ball boy': 'Student and ball boy',
  'Padre de Chad': "Chad's father",
  'Madre de Chad': "Chad's mother",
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
        role: roleMap[character.rol] ?? character.rol,
        status: statusMap[character.estatus] ?? character.estatus,
        specialty: specialtyMap[character.especialidad] ?? character.especialidad,
        gender: genderMap[character['género']] ?? 'Neutral',
        hairColor: hairColorMap[character.color_pelo] ?? character.color_pelo,
        height: heightMap[character.altura] ?? character.altura,
        team: teamMap[character.equipo] ?? character.equipo,
        occupation: occupationMap[character.ocupacion] ?? character.ocupacion,
        imageFile: imgPath,
        emojis: character.emojis ?? [],
        silhouettePath: imgPath,
      };
    }),
  );
}
