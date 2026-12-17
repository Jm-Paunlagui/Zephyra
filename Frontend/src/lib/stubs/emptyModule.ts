/**
 * Intentionally empty module.
 *
 * `next.config.ts` aliases `@aws-sdk/client-s3` to this file. `unzipper@>=0.12` lazily
 * `require`s that optional SDK in its S3 reader branch; exceljs reaches unzipper only
 * through its Node streaming reader, and the browser never takes the S3 branch.
 * The alias lets the bundler resolve the specifier without shipping the AWS SDK.
 *
 * @module lib/stubs/emptyModule
 */
export {};
