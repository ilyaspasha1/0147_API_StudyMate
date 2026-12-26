process.env.NODE_ENV = 'test';
if (!process.env.JWT_ACCESS_SECRET) {
  process.env.JWT_ACCESS_SECRET = 'test_only_access_secret_value_not_for_production_123456';
}
if (!process.env.JWT_REFRESH_SECRET) {
  process.env.JWT_REFRESH_SECRET = 'test_only_refresh_secret_value_not_for_production_123456';
}
process.env.BCRYPT_SALT_ROUNDS = '4';
