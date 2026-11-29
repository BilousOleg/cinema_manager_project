const request = require('supertest');
const { expect } = require('chai');
const app = require('../app');

describe('Testing actor entities', () => {
  describe('GET /api/actors', () => {
    it('response should return []', done => {
      request(app)
        .get('/api/actors')
        .expect(200)
        .then(res => {
          expect(res.body).to.be.an('array');
          done();
        })
        .catch(err => done(err));
    });
  });
});
