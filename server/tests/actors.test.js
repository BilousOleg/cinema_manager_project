const request = require('supertest');
const { expect } = require('chai');
const app = require('../app');
const {
  PERSON_VALIDATION_SCHEMA,
  PAGINATION_VALIDATION_SCHEMA,
  positiveIntegerValidationSchema,
} = require('../utils/validationSchemas');

describe('Testing actor entities', () => {
  let countryId;

  // Попередньо отримуємо countryId з бази для створення валідного актора
  before(done => {
    request(app)
      .get('/api/countries')
      .expect(200)
      .then(res => {
        expect(res.body.data).to.be.an('array').that.is.not.empty;
        countryId = res.body.data[0].id;
        done();
      })
      .catch(err => done(err));
  });

  // Функція для створення валідного актора
  const getValidActorData = () => ({
    firstName: 'Test',
    lastName: 'Testovych',
    birthDate: '1991-11-29',
    countryId,
    photo: null,
    biography: 'A long story',
  });

  // /api/actors
  describe('Endpoints without actorId', () => {
    describe('POST /api/actors', () => {
      let actorId;

      // Після кожно тесту створений актор видаляється
      afterEach(() => {
        if (!actorId) return;

        return request(app)
          .delete(`/api/actors/${actorId}`)
          .expect(204)
          .then(() => {
            actorId = null;
          });
      });

      it('should create an actor', () => {
        const validActorData = getValidActorData();

        return request(app)
          .post('/api/actors')
          .send(validActorData)
          .expect(201)
          .then(res => {
            expect(res.body).to.have.property('data');
            expect(res.body.data).to.have.property('id');
            expect(res.body.data).to.have.property('Person');

            actorId = res.body.data.id;

            const {
              firstName,
              lastName,
              birthDate,
              countryId,
              photo,
              biography,
            } = res.body.data.Person;

            PERSON_VALIDATION_SCHEMA.validateSync({
              firstName,
              lastName,
              birthDate,
              countryId,
              photo,
              biography,
            });
          });
      });
    });

    describe('GET /api/actors', () => {
      it('response should return actors array []', done => {
        request(app)
          .get('/api/actors')
          .expect(200)
          .then(res => {
            expect(res.body.data).to.be.an('array');

            // pagination
            expect(res.body).to.have.property('pagination');
            expect(res.body.pagination).to.have.property('page');
            expect(res.body.pagination).to.have.property('results');
            expect(res.body.pagination).to.have.property('total');
            expect(res.body.pagination).to.have.property('totalPages');

            const { page, results, total, totalPages } = res.body.pagination;

            PAGINATION_VALIDATION_SCHEMA.validateSync({
              page,
              results,
            });
            positiveIntegerValidationSchema('Total', 1).validateSync(total);
            positiveIntegerValidationSchema('Total pages', 1).validateSync(
              totalPages
            );
            // data
            expect(res.body).to.have.property('data');
            done();
          })
          .catch(err => done(err));
      });
    });
  });

  // /api/actors/:id
  describe('Endpoints with actorId', () => {
    // Функція створення тестового актора з валідними даними та отримання його id
    const createTestActor = () => {
      return request(app)
        .post('/api/actors')
        .send(getValidActorData())
        .expect(201)
        .then(res => res.body.data.id);
    };

    let actorId;

    // Перед кожним тестом створюється новий актор
    beforeEach(done => {
      createTestActor()
        .then(id => {
          actorId = id;
          done();
        })
        .catch(err => done(err));
    });

    // Після кожного тесту - видаляється
    afterEach(done => {
      if (!actorId) {
        return done();
      }

      request(app)
        .delete(`/api/actors/${actorId}`)
        .then(res => {
          expect(res.status).to.be.oneOf([204, 404]);
          actorId = null;
          done();
        })
        .catch(err => done(err));
    });

    describe('GET /api/actors/:id', () => {
      it('should return an actor by id', done => {
        request(app)
          .get(`/api/actors/${actorId}`)
          .expect(200)
          .then(res => {
            expect(res.body).to.have.property('data');
            expect(res.body.data.id).to.equal(actorId);
            expect(res.body.data.Person).to.be.an('object');
            expect(res.body.data.Movies).to.be.an('array');

            const {
              firstName,
              lastName,
              birthDate,
              countryId,
              photo,
              biography,
            } = res.body.data.Person;

            PERSON_VALIDATION_SCHEMA.validateSync({
              firstName,
              lastName,
              birthDate,
              countryId,
              photo,
              biography,
            });
            done();
          })
          .catch(err => done(err));
      });
    });

    describe('PATCH /api/actors/:id', () => {
      it('should update an actor', done => {
        const updatedData = {
          ...getValidActorData(),
          firstName: 'Updated',
        };

        request(app)
          .patch(`/api/actors/${actorId}`)
          .send(updatedData)
          .expect(200)
          .then(res => {
            expect(res.body).to.have.property('data');
            expect(res.body.data.id).to.equal(actorId);
            expect(res.body.data.Person).to.be.an('object');
            expect(res.body.data.Person.firstName).to.equal('Updated');

            const {
              firstName,
              lastName,
              birthDate,
              countryId,
              photo,
              biography,
            } = res.body.data.Person;

            PERSON_VALIDATION_SCHEMA.validateSync({
              firstName,
              lastName,
              birthDate,
              countryId,
              photo,
              biography,
            });
            done();
          })
          .catch(err => done(err));
      });
    });

    describe('DELETE /api/actors/:id', () => {
      it('should delete an actor', done => {
        const id = actorId;

        request(app)
          .delete(`/api/actors/${id}`)
          .expect(204)
          .then(() => {
            actorId = null;

            return request(app).get(`/api/actors/${id}`).expect(404);
          })
          .then(() => done())
          .catch(err => done(err));
      });
    });
  });
});
