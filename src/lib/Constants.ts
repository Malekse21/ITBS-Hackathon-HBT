export default class Constants {
  static MATCH_METHODS = {
    EXACT: 0,
    PARTIAL: 1,
    REGEX: 2,
  };

  static TRUE = 1;
  static FALSE = 0;

  static FILTER_METHODS = {
    SUBSTITUTE: 0,
    CENSOR: 1,
    REMOVE: 2,
  };

  static LOGGING_LEVELS = {
    ERROR: 0,
    WARN: 1,
    INFO: 2,
    DEBUG: 3,
  };
}
