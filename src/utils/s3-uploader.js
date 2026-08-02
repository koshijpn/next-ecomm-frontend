import { PUBLIC_AWS_REGION, PUBLIC_AWS_BUCKET, PUBLIC_IDENTITY_POOL_ID } from '$env/static/public';
import { CognitoIdentityClient } from '@aws-sdk/client-cognito-identity';
import { S3Client } from '@aws-sdk/client-s3';
import { fromCognitoIdentityPool } from '@aws-sdk/credential-provider-cognito-identity';
import { Upload } from '@aws-sdk/lib-storage';

const AWS_REGION_PATTERN = /^[a-z]{2}(?:-gov)?-[a-z]+-\d$/;

if (!AWS_REGION_PATTERN.test(PUBLIC_AWS_REGION)) {
  throw new Error('Invalid PUBLIC_AWS_REGION');
}

const s3Client = new S3Client({
  region: PUBLIC_AWS_REGION,
  credentials: fromCognitoIdentityPool({
    client: new CognitoIdentityClient({ region: PUBLIC_AWS_REGION }),
    identityPoolId: PUBLIC_IDENTITY_POOL_ID
  })
});

export async function uploadMedia (file, directory = "") {
  // example.jpg
  // exaple@&  => example--
  // dir = images (folder)

  const getFileExtension = (str) => str.slice(str.lastIndexOf(".")); // .jpg
  const directoryKey = directory ? directory + "/" : ""; // images/
  const fileName = file.name.replace(/\.[^/.]+$/, "").replace(/[^a-z0-9]/gi, '-').toLowerCase(); // example /if other thing (a-z and 0-9) change to -
  const fileExtention = getFileExtension(file.name) // call getFileExtension ()
  const fullKey = directoryKey + fileName + fileExtention; // images/example.jpg => url

  const upload = new Upload({
    client: s3Client,
    params: {
      Bucket: PUBLIC_AWS_BUCKET,
      Key: fullKey,
      Body: file,
    }
  });

  try {
    const res = await upload.done();
    return [file.name, res.Location];
  } catch (err) {
    return alert(`There was an error uploading your photo: ${err}`);
  }
}
