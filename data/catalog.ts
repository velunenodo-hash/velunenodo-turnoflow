export type Service = {
  id: number;
  name: string;
  price: number;
  duration: string;
  deposit: number;
  staffIds: number[];
};

export type ServiceCategory = {
  id: number;
  name: string;
  services: Service[];
};

export const categories: ServiceCategory[] = [
  {
    id: 1,
    name: "Uñas",
    services: [
      {
        id: 101,
        name: "Semipermanente",
        price: 14000,
        duration: "1 h",
        deposit: 3000,
        staffIds: [1],
      },
      {
        id: 102,
        name: "Kapping de uñas",
        price: 21000,
        duration: "1 h",
        deposit: 3000,
        staffIds: [1, 2],
      },
      {
        id: 103,
        name: "Esculpidas N° 1",
        price: 24000,
        duration: "2 h",
        deposit: 3000,
        staffIds: [1],
      },
      {
        id: 104,
        name: "Esculpidas N° 2",
        price: 23000,
        duration: "2 h",
        deposit: 3000,
        staffIds: [1],
      },
      {
        id: 105,
        name: "Esculpidas N° 3",
        price: 26000,
        duration: "2 h",
        deposit: 3000,
        staffIds: [1],
      },
    ],
  },
  {
    id: 2,
    name: "Pestañas",
    services: [
      {
        id: 201,
        name: "Tecnológica 6D",
        price: 27000,
        duration: "1 h 30 min",
        deposit: 3000,
        staffIds: [2],
      },
      {
        id: 202,
        name: "Pestañas FOXY",
        price: 28000,
        duration: "1 h 30 min",
        deposit: 3000,
        staffIds: [2],
      },
      {
        id: 203,
        name: "Tecnológica 4D",
        price: 25000,
        duration: "1 h 30 min",
        deposit: 3000,
        staffIds: [2],
      },
      {
        id: 204,
        name: "Pestañas clásicas",
        price: 22000,
        duration: "2 h",
        deposit: 3000,
        staffIds: [2],
      },
      {
        id: 205,
        name: "Pestañas híbridas",
        price: 23000,
        duration: "2 h",
        deposit: 3000,
        staffIds: [2],
      },
    ],
  },
  {
    id: 3,
    name: "Cejas y lifting de pestañas",
    services: [
      {
        id: 301,
        name: "Lifting de pestañas + perfilado + laminado",
        price: 33000,
        duration: "1 h 50 min",
        deposit: 3000,
        staffIds: [2],
      },
      {
        id: 302,
        name: "Perfilado + laminado + henna",
        price: 22000,
        duration: "1 h",
        deposit: 3000,
        staffIds: [2],
      },
      {
        id: 303,
        name: "Lifting de pestañas",
        price: 20000,
        duration: "1 h 5 min",
        deposit: 3000,
        staffIds: [2],
      },
      {
        id: 304,
        name: "Perfilado + henna",
        price: 14000,
        duration: "50 min",
        deposit: 3000,
        staffIds: [2],
      },
    ],
  },
  {
    id: 4,
    name: "Cosmetología",
    services: [
      {
        id: 401,
        name: "Limpieza profunda con dermaplaning",
        price: 25000,
        duration: "50 min",
        deposit: 3000,
        staffIds: [2],
      },
      {
        id: 402,
        name: "Limpieza facial premium",
        price: 28000,
        duration: "1 h",
        deposit: 3000,
        staffIds: [2],
      },
      {
        id: 403,
        name: "Hidratación facial",
        price: 22000,
        duration: "45 min",
        deposit: 3000,
        staffIds: [2],
      },
    ],
  },
  {
    id: 5,
    name: "Belleza de pies",
    services: [
      {
        id: 501,
        name: "Belleza de pies completa",
        price: 18000,
        duration: "1 h",
        deposit: 3000,
        staffIds: [1],
      },
      {
        id: 502,
        name: "Pedicuría + esmaltado",
        price: 21000,
        duration: "1 h 15 min",
        deposit: 3000,
        staffIds: [1],
      },
    ],
  },
];