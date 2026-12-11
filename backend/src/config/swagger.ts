export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Event Ticket Booking System API',
    version: '1.0.0',
    description:
      'RESTful API for managing events, user authentication, and atomic ticket bookings.',
  },
  servers: [
    {
      url: 'http://localhost:5000',
      description: 'Local development server',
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
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string' },
              message: { type: 'string' },
              details: { type: 'array', items: { type: 'object' } },
            },
          },
        },
      },
      RegisterRequest: {
        type: 'object',
        required: ['name', 'email', 'password'],
        properties: {
          name: { type: 'string', example: 'Alice Johnson' },
          email: { type: 'string', format: 'email', example: 'alice@example.com' },
          password: { type: 'string', minLength: 8, example: 'Password123!' },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'alice@example.com' },
          password: { type: 'string', example: 'Password123!' },
        },
      },
      EventInput: {
        type: 'object',
        required: ['eventCode', 'name', 'venue', 'category', 'dateTime', 'ticketPrice', 'seatsAvailable'],
        properties: {
          eventCode: { type: 'string', example: 'CONF-2026' },
          name: { type: 'string', example: 'Cloud Engineering Summit' },
          venue: { type: 'string', example: 'Convention Center' },
          category: { type: 'string', example: 'conference' },
          dateTime: { type: 'string', format: 'date-time', example: '2027-05-15T18:00:00.000Z' },
          ticketPrice: { type: 'number', minimum: 0, example: 120.5 },
          seatsAvailable: { type: 'integer', minimum: 0, example: 250 },
        },
      },
      BookTicketsRequest: {
        type: 'object',
        required: ['tickets'],
        properties: {
          tickets: { type: 'integer', minimum: 1, example: 2 },
        },
      },
      AddSeatsRequest: {
        type: 'object',
        required: ['seats'],
        properties: {
          seats: { type: 'integer', minimum: 1, example: 50 },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        summary: 'Health check',
        responses: {
          200: { description: 'Service is healthy' },
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user account',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/RegisterRequest' } },
          },
        },
        responses: {
          201: { description: 'User registered with JWT token' },
          400: { description: 'Validation error' },
          409: { description: 'Email already exists' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate and obtain a JWT token',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } },
          },
        },
        responses: {
          200: { description: 'Authenticated successfully' },
          401: { description: 'Invalid credentials' },
        },
      },
    },
    '/api/events': {
      get: {
        tags: ['Events'],
        summary: 'List upcoming events (paginated)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          200: { description: 'Paginated list of upcoming events' },
          401: { description: 'Unauthorized' },
        },
      },
      post: {
        tags: ['Events'],
        summary: 'Create a new event (Admin only)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/EventInput' } },
          },
        },
        responses: {
          201: { description: 'Event created' },
          403: { description: 'Admin role required' },
          409: { description: 'Duplicate eventCode' },
        },
      },
    },
    '/api/events/search': {
      get: {
        tags: ['Events'],
        summary: 'Search events by name, venue, category, date range, or price range',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'name', in: 'query', schema: { type: 'string' } },
          { name: 'venue', in: 'query', schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'startDate', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'endDate', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'minPrice', in: 'query', schema: { type: 'number' } },
          { name: 'maxPrice', in: 'query', schema: { type: 'number' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          200: { description: 'Matching events' },
          400: { description: 'Invalid filter parameters' },
        },
      },
    },
    '/api/events/{id}': {
      put: {
        tags: ['Events'],
        summary: 'Update an event (Admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/EventInput' } },
          },
        },
        responses: {
          200: { description: 'Event updated' },
          404: { description: 'Event not found' },
          409: { description: 'Duplicate eventCode' },
        },
      },
      delete: {
        tags: ['Events'],
        summary: 'Delete an event (Admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          200: { description: 'Event deleted' },
          404: { description: 'Event not found' },
        },
      },
    },
    '/api/events/{id}/book': {
      post: {
        tags: ['Bookings'],
        summary: 'Book tickets for an upcoming event',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/BookTicketsRequest' } },
          },
        },
        responses: {
          201: { description: 'Booking confirmed' },
          400: { description: 'Invalid ticket count, insufficient seats, or past event' },
          404: { description: 'Event not found' },
        },
      },
    },
    '/api/events/{id}/add-seats': {
      post: {
        tags: ['Bookings'],
        summary: 'Add seats to an event (Admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/AddSeatsRequest' } },
          },
        },
        responses: {
          200: { description: 'Seats added' },
          403: { description: 'Admin role required' },
          404: { description: 'Event not found' },
        },
      },
    },
    '/api/bookings/me': {
      get: {
        tags: ['Bookings'],
        summary: 'List bookings for the authenticated user',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          200: { description: 'User bookings' },
        },
      },
    },
    '/api/bookings/{id}/cancel': {
      post: {
        tags: ['Bookings'],
        summary: 'Cancel a booking before the event starts',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          200: { description: 'Booking cancelled and seats restored' },
          400: { description: 'Already cancelled or event already started' },
          403: { description: 'Cannot cancel another user booking' },
          404: { description: 'Booking not found' },
        },
      },
    },
  },
};
