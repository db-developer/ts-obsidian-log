// ensure tests will be run in the right order
import "./@config/typedoc/00.01.navigation.test";
import "./@config/dist/00.02.extract.test";
import "./@config/rollup/00.03.sourcemap.test";
import "./@config/package-test/00.04.package-test.test";
import "./00.50.package.exports.test";
import "./01.01.log.internal.test";
import "./02.00.log.import.test";
import "./02.02.log.init.test";
import "./03.01.log.public-methods.test";
import "./03.02.log.debug-warning.test";
import "./03.03.log.set-settings.test";
import "./03.04.log.console-binding.test";
import "./04.01.log.notice.test";
import "./99.00.index.test";