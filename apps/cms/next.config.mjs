import { withPayload } from '@payloadcms/next/withPayload';
export default withPayload({
  transpilePackages: ['@travel/contracts', '@travel/catalog'],
  poweredByHeader: false,
});
