// src/services/NotificationService.js
import { KJUR } from 'jsrsasign';

const SERVICE_ACCOUNT = {
  "client_email": "firebase-adminsdk-fbsvc@office-app-6dd2d.iam.gserviceaccount.com",
  "private_key": "-----BEGIN PRIVATE KEY-----\nMIIEvAIBADANBgkqhkiG9w0BAQEFAASCBKYwggSiAgEAAoIBAQDMGV2Vv+WtEsTC\nrC2aSylHJCvcfgvdD8Z9QDm8AXGES9YMqykReJE/gwcZBSN5EaXo6VR97YDe6bE8\nnf2687ntHyaOzrBgJQgrJ3hj0ARkCepuzJiNR09tmIVcE4QQIFOpNlATdPegkNtZ\nlZwiNls+ArOwoYCnpANrVk/wtDV0YmPkTdx2uz1BKKNjYJjQdVkyMxqW5+P0HRDa\ncjGirWYprW1G7jSF68p7QTpe0Y7bf3wqGI7el2X/DgnjlDex+rK9YN1JV5WktZAW\nsRGZ43W3b4uuo0ySpPf6yqzLyTCtN97xcfcPCgLjToMWBvovBQcKSAqJIahA2oX/\nvZEz+2VVAgMBAAECggEADMHNIANll2LOmkhpdUpwuGSiD98aXg/oB9jQLa3SwEJ+\njOjUi/tYQNBaIjiNq2SXVS6NvG1Fmn6gOGS7q514/UGZhwro6qmF5YSgZBoSxtn5\nJZceNekY0DCHWBD+4S8pa4XcjXVzK5MXqCAk091H6LashUQi/CzRQI/y4TMHtaV6\nyQJuJftbg1mabkGbedGvlTtB7sgzhOduv6hXtg9LH0zoA6W7NNZwAPO3E99XS+wP\nSlNQl7rKB78mnFm5XI1yKrdiVtIK0msbzl3tO+PZWgEDzIpzt82PdQJV09fZ1BB2\nyIcriYtKpDjogHFaBCLqT5FTRrHapeSPJDpxBydbQQKBgQDvjxqoRli9+mAKLf2b\nheDOC1jnxSr0AZ4Qk1oRA+XIDTYmEUG3P7O4UsfsRYT1/GOiAQ+WXgASBCFYZGbh\nZ7rBAC6vAc5trSQ/1DsZv3yhaFoV9PcHVXN1nWZx2O+u1+9h4kK4PTwz+odyIa9D\n5vlBnB1IqvhJQrBYRwlsmm6+8QKBgQDaG0D2tbz1eQBbjkCHoOAoejsDghcelSxi\nOPGg2wD0q9PVlIPrICk6VrzW4mG1ukxAa2iSfKv3ZEeZ4lCU1IV6HRdd80TPHLb7\n4fGWVLL0MMWP4DzIwQpPBVljHyhlceXhjTgIQi40mRqY9o9YcjFS03539LbROoBG\nC5kWZaeUpQKBgFmVrmZXSEBjLR8ha8GJIzRqUej6dsGhCTcxo3DRgFB7gFBkC6s3\ni0HW0ySsKrjClY+zzdxxcp1KJh4kDcUlQVWDd/HCPywMn42vFBrg3P6PQ4EKhoab\nkf3dyr2wXpGH9uEn98NmQuk9OwGXTy+ZZIUAmILgTNE4uzGH/yI57khBAoGAMLY3\niyJJ4pU0xD4AIYqHpeKuvXjXiwgMEp/fL2raSsr5k9EIqYHUU2g94sxKwFisYRLc\nFyNrEOS/rRnDn4nbictnhZ8odg1WvOjYmRevpCQka57MVJXwpHdwYFf8ILQQgJCW\nvBlz0mGDdDhVCY7vfy0nKMlp707eiUZb2Ym4pNUCgYBakHGEpijSfPdc3+my2TlQ\nzeLy5ghaKlZxxORCK8hJsc2/fCOCCrw4uqOdKIJ4KbuUnlEBXkQwZH5c3cb95Fq6\nMIzAtZL3WkWV4UAdquVmH1FYSuX8TCsMdGnp6lQBAhMtlq1B/cCEkK3YE7tG3v9W\nbPWNKNXI9lMiwA/qvnmtAw==\n-----END PRIVATE KEY-----\n",
  "project_id": "office-app-6dd2d",
};

/**
 * Mints a short-lived OAuth2 Access Token for FCM v1
 */
const getAccessToken = () => {
  return new Promise((resolve, reject) => {
    try {
      const now = Math.floor(Date.now() / 1000);
      const payload = {
        iss: SERVICE_ACCOUNT.client_email,
        sub: SERVICE_ACCOUNT.client_email,
        aud: "https://oauth2.googleapis.com/token",
        iat: now,
        exp: now + 3600, // Token valid for 1 hour
        scope: "https://www.googleapis.com/auth/firebase.messaging"
      };

      const sHeader = JSON.stringify({ alg: 'RS256', typ: 'JWT' });
      const sPayload = JSON.stringify(payload);
      
      // Sign the token using your private key
      const sJWT = KJUR.jws.JWS.sign("RS256", sHeader, sPayload, SERVICE_ACCOUNT.private_key);

      fetch("https://oauth2.googleapis.com/token", {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${sJWT}`
      })
      .then(res => res.json())
      .then(json => resolve(json.access_token))
      .catch(reject);
    } catch (err) {
      reject(err);
    }
  });
};



/**
 * Sends notifications to a list of tokens
 */

export const notifyAdmins = async (adminTokens, applicantName, scheme) => {
  try {
    const token = await getAccessToken();
    const url = `https://fcm.googleapis.com/v1/projects/${SERVICE_ACCOUNT.project_id}/messages:send`;

    const requests = adminTokens.map(fcmToken => {
      const message = {
        message: {
          token: fcmToken,
          notification: {
            title: 'New Application!',
            body: `${applicantName} applied for ${scheme}`,
          },
          android: {
            priority: "high",
            notification: { channel_id: "default" }
          }
        }
      };

      return fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(message)
      });
    });

    await Promise.all(requests);
    console.log("All admin notifications sent successfully.");
  } catch (error) {
    console.error("Error sending push notifications:", error);
  }
};

export const sendPushToClientPayment = async (clientToken,clientName,remainingFees) => {
  const accessToken = await getAccessToken();
  const PROJECT_ID = SERVICE_ACCOUNT.project_id;
  try {
    const message = {
      message: {
        token: clientToken,   // ✅ Single token only
        notification: {
          title: 'Payment Reminder',
          body: `Hello ${clientName}, this is a gentle reminder that ₹${remainingFees} is still pending. Kindly clear the dues.`
        },
        android: {
          priority: "high",
          notification: {
            channel_id: "default",
          },
        },
      },
    };

    const response = await fetch(
      `https://fcm.googleapis.com/v1/projects/${PROJECT_ID}/messages:send`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(message),
      }
    );

    const result = await response.json();
    console.log("Notification sent:", result);

  } catch (error) {
    console.error("Failed to send notification:", error);
  }
};

export const sendPushToAdmins = async (adminTokens, applicantName, scheme) => {
  try {
    const accessToken = await getAccessToken();
    const PROJECT_ID = SERVICE_ACCOUNT.project_id;
    //alert(111111)
    const results = await Promise.all(adminTokens.map(async (token) => {
      const message = {
        message: {
          token: token,
          notification: {
            title: 'New Application Received!',
            body: `${applicantName} applied for ${scheme}`,
          },
          android: {
            priority: "high",
            notification: {
              channel_id: "default", // Ensure this channel exists in the Admin app
            }
          }
        },
      };

      return fetch(`https://fcm.googleapis.com/v1/projects/${PROJECT_ID}/messages:send`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(message),
      });
    }));

    console.log("Notifications sent to admins");
  } catch (error) {
    console.error("Failed to send notifications:", error);
  }
};