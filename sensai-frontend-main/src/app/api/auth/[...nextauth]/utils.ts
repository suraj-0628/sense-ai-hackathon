/**
 * Server-side utility functions for authentication
 */

interface UserData {
  email: string;
  given_name?: string;
  family_name?: string;
  name?: string;
  image?: string;
  id?: string;
}

interface AccountData {
  access_token?: string;
  id_token?: string;
  provider?: string;
}

/**
 * Send user authentication data to the backend after successful Google login
 * This is a server-side implementation for NextAuth callbacks
 */
export async function registerUserWithBackend(
  user: UserData,
  account: AccountData
): Promise<any> {
  const backendUrl = `${process.env.BACKEND_URL}/auth/login`;
  const payload = {
    email: user.email,
    given_name: user.given_name || user.name?.split(' ')[0] || '',
    family_name: user.family_name || user.name?.split(' ').slice(1).join(' ') || '',
    id_token: account.id_token
  };

  console.log("Attempting to authenticate with backend:", { backendUrl, email: payload.email });

  const response = await fetch(backendUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    console.error("Backend auth error response:", errorData);
    throw new Error(`Backend auth failed: ${response.status} - ${JSON.stringify(errorData)}`);
  }

  // Return the raw response data - assuming it contains an 'id' field directly
  const data = await response.json();
  
  console.log("Backend authentication successful. Full response:", data);
  
  // Make sure the ID exists and is returned properly
  if (!data.id) {
    console.error("Backend response missing ID field. Full response was:", data);
  }
  
  return data;
} 