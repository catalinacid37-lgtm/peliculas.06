import express from 'express';
import cors from 'cors';
import { Sequelize, DataTypes } from 'sequelize';

// Conexión PostgreSQL
const sequelize = new Sequelize('peliculas_db', 'postgres', 'bcibcibci', {
  host: 'localhost',
  dialect: 'postgres',
});

// Modelos
const Pelicula = sequelize.define('Pelicula', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  titulo: { type: DataTypes.STRING(150), allowNull: false },
  anio: { type: DataTypes.INTEGER, allowNull: false }
}, { tableName: 'peliculas', timestamps: false });

const Actor = sequelize.define('Actor', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  nombre: { type: DataTypes.STRING(120), allowNull: false },
  fecha_nacimiento: { type: DataTypes.DATEONLY, allowNull: false }
}, { tableName: 'actores', timestamps: false });

const PeliculasActores = sequelize.define('PeliculasActores', {}, {
  tableName: 'peliculas_actores', timestamps: false
});

// Relaciones N-N
Pelicula.belongsToMany(Actor, { through: PeliculasActores, foreignKey: 'pelicula_id', otherKey: 'actor_id' });
Actor.belongsToMany(Pelicula, { through: PeliculasActores, foreignKey: 'actor_id', otherKey: 'pelicula_id' });

const app = express();
app.use(cors());
app.use(express.json());

// Rutas
app.get('/peliculas', async (_req, res) => {
  const peliculas = await Pelicula.findAll({
    include: { model: Actor, through: { attributes: [] } }
  });
  res.json(peliculas);
});

app.post('/peliculas', async (req, res) => {
  try {
    const { titulo, anio } = req.body;
    const pelicula = await Pelicula.create({ titulo, anio });
    res.status(201).json(pelicula);
  } catch (e) {
    res.status(400).json({ ok: false, mensaje: e.message });
  }
});

app.get('/actores', async (_req, res) => {
  const actores = await Actor.findAll({
    include: { model: Pelicula, through: { attributes: [] } }
  });
  res.json(actores);
});

app.post('/actores', async (req, res) => {
  try {
    const { nombre, fecha_nacimiento } = req.body;
    const actor = await Actor.create({ nombre, fecha_nacimiento });
    res.status(201).json(actor);
  } catch (e) {
    res.status(400).json({ ok: false, mensaje: e.message });
  }
});

// Asignación transaccional
app.post('/asignar-actor', async (req, res) => {
  const { pelicula_id, actor_id } = req.body;
  try {
    await sequelize.transaction(async (t) => {
      await PeliculasActores.create({ pelicula_id, actor_id }, { transaction: t });
    });
    res.json({ ok: true, mensaje: 'Actor asignado a película' });
  } catch (e) {
    res.status(400).json({ ok: false, mensaje: e.message });
  }
});

// Iniciar servidor y sincronizar DB
(async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync(); // crea tablas si no existen
    app.listen(3000, () => console.log('API en http://localhost:3000'));
  } catch (e) {
    console.error('Error DB:', e);
  }
})();
