// local imports
import database, { migrateDb, cleanDb } from '~/server/database'
import findProjectFunds from './findProjectFunds'

// make sure we have a valid database to test against
beforeEach(migrateDb)
afterEach(cleanDb)

test('can find funds that specify a language criteria')

test('can find funds that set a minimum star criteria')

test('can find funds that set a maximum star criteria')
