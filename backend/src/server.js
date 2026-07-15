const app = require('./app');

const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`Pulso API disponible en http://localhost:${port}`);
});
