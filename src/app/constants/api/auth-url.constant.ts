import { BASE_URL } from '@/app/constants/api/base-url.constant';

const LOGIN_URL = BASE_URL + '/auth/login';
const REGISTER_URL = BASE_URL + '/auth/register';
const REFRESH_TOKEN_URL = BASE_URL + '/auth/refresh';

export {
  LOGIN_URL,
  REGISTER_URL,
  REFRESH_TOKEN_URL
}