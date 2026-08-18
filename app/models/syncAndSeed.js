// Creates the model's table if it does not exist, then runs `seed` only when
// the table is empty.
//
// This replaces the previous `sync({ force: true })` calls, which dropped and
// recreated every table on each boot. That was survivable with manual, rare
// deploys; with automated deploys it would destroy all user data on every
// release.
//
// Note that a plain sync() creates missing tables but does not alter existing
// ones, so schema changes still need a migration.
module.exports = function syncAndSeed(model, name, seed) {
  return model
    .sync()
    .then(function () {
      return model.count();
    })
    .then(function (count) {
      if (count > 0 || !seed) {
        return null;
      }
      return seed();
    })
    .catch(function (err) {
      // Swallowed deliberately: an unreachable database used to reject here
      // with no handler, which terminates the process on Node 15+.
      console.log("Unable to sync " + name + ":", err.message);
    });
};
