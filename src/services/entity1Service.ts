import axios from 'axios';

const ENTITY1_SERVICE_URL = process.env.ENTITY1_SERVICE_URL || 'http://localhost:3000';
const ENTITY1_CHECK_ENDPOINT = process.env.ENTITY1_CHECK_ENDPOINT || '/api/clients';
const SKIP_ENTITY1_CHECK = process.env.SKIP_ENTITY1_CHECK === 'true';

export async function checkEntity1Exists(entity1Id: string): Promise<boolean> {
  if (SKIP_ENTITY1_CHECK) {
    console.warn('WARNING: Entity1 existence check is DISABLED. This should only be used for development!');
    return true;
  }

  
  try {
    const url = `${ENTITY1_SERVICE_URL}${ENTITY1_CHECK_ENDPOINT}/${entity1Id}`;
    
    const response = await axios.get(url, {
      timeout: 5000,
      validateStatus: (status) => status === 200 || status === 404
    });
    return response.status === 200;
  } 
  catch (error) {
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 404) {
        return false;
      }
      if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT' || !error.response) {
        throw new Error(`Entity1 service is unavailable at ${ENTITY1_SERVICE_URL}`);
      }
    }
    throw error;
  }
}

