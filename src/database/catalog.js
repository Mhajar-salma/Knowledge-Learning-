/**
 * @file Beta catalogue required by the specification (prices in cents).
 * @module database/catalog
 */

const LOREM = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed non risus. Suspendisse lectus tortor, dignissim sit amet, adipiscing nec, ultricies sed, dolor.',
  'Cras elementum ultrices diam. Maecenas ligula massa, varius a, semper congue, euismod non, mi. Proin porttitor, orci nec nonummy molestie, enim est eleifend mi, non fermentum diam nisl sit amet erat.',
  'Duis semper. Duis arcu massa, scelerisque vitae, consequat in, pretium a, enim. Pellentesque congue. Ut in risus volutpat libero pharetra tempor. Cras vestibulum bibendum augue.',
  'Praesent egestas leo in pede. Praesent blandit odio eu enim. Pellentesque sed dui ut augue blandit sodales. Vestibulum ante ipsum primis in faucibus orci luctus et ultrices posuere cubilia Curae.',
].join('\n\n');

/** @type {Array<{name: string, description: string, courses: Array<{title: string, price: number, lessons: Array<{title: string, price: number}>}>}>} */
const CATALOG = [
  {
    name: 'Musique',
    description: 'Apprenez à jouer de votre premier instrument.',
    courses: [
      {
        title: "Cursus d'initiation à la guitare",
        price: 5000,
        lessons: [{ title: "Découverte de l'instrument", price: 2600 }, { title: 'Les accords et les gammes', price: 2600 }],
      },
      {
        title: "Cursus d'initiation au piano",
        price: 5000,
        lessons: [{ title: "Découverte de l'instrument", price: 2600 }, { title: 'Les accords et les gammes', price: 2600 }],
      },
    ],
  },
  {
    name: 'Informatique',
    description: 'Les bases pour créer vos propres sites web.',
    courses: [{
      title: "Cursus d'initiation au développement web",
      price: 6000,
      lessons: [{ title: 'Les langages Html et CSS', price: 3200 }, { title: 'Dynamiser votre site avec Javascript', price: 3200 }],
    }],
  },
  {
    name: 'Jardinage',
    description: 'Cultivez votre jardin au fil des saisons.',
    courses: [{
      title: "Cursus d'initiation au jardinage",
      price: 3000,
      lessons: [{ title: 'Les outils du jardinier', price: 1600 }, { title: 'Jardiner avec la lune', price: 1600 }],
    }],
  },
  {
    name: 'Cuisine',
    description: 'Des techniques de base à la présentation des assiettes.',
    courses: [
      {
        title: "Cursus d'initiation à la cuisine",
        price: 4400,
        lessons: [{ title: 'Les modes de cuisson', price: 2300 }, { title: 'Les saveurs', price: 2300 }],
      },
      {
        title: "Cursus d'initiation à l'art du dressage culinaire",
        price: 4800,
        lessons: [{ title: "Mettre en œuvre le style dans l'assiette", price: 2600 }, { title: 'Harmoniser un repas à quatre plats', price: 2600 }],
      },
    ],
  },
];

module.exports = { CATALOG, LOREM };
