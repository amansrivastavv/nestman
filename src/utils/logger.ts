import chalk from 'chalk';

export const logger = {
  info: (msg: string) => console.log(chalk.blue('ℹ'), msg),
  success: (msg: string) => console.log(chalk.green('✔'), msg),
  warn: (msg: string) => console.log(chalk.yellow('⚠'), msg),
  error: (msg: string) => console.log(chalk.red('✖'), msg),
  banner: () => {
    console.log(
      chalk.cyan.bold(`
  _  _         _   __  __          
 | \\| |___ ___| |_|  \\/  |__ _ _ _ 
 | .  / -_|_-<  _| |\\/| / _\` | ' \\
 |_|\\_\\___/__/\\__|_|  |_|\\__,_|_||_|
      `)
    );
    console.log(chalk.bold.dim('  Production-ready NestJS CLI boilerplate generator\n'));
  },
};
