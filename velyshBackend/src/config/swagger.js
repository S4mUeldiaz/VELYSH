import swaggerJsdoc from 'swagger-jsdoc'

const options = {
  definition: {
    openapi: '3.0.0',

    info: {
      title: 'API REST VELYSH',
      version: '1.0.0',
      description: 'Documentación de la API REST del proyecto VELYSH',
    },

    // URL relativa: Swagger UI llama al mismo dominio desde el que se abrió
    // (localhost:3001 en desarrollo, la URL de Azure en producción), así no hay
    // CORS ni llamadas a un localhost equivocado.
    servers: [
      {
        url: '/',
        description: 'Servidor actual',
      },
    ],

    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },

    // Seguridad global: el token de "Authorize" se envía en TODAS las
    // peticiones, no solo en las rutas que declaran `security` una por una.
    security: [{ bearerAuth: [] }],
  },

  apis: ['./src/routes/*.js'],
}

const swaggerSpec = swaggerJsdoc(options)

export default swaggerSpec