{
  description = "airmonitor - ESP32-S3 environment monitor firmware dev shell";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-25.11";

    flake-parts.url = "github:hercules-ci/flake-parts";

    treefmt-nix = {
      url = "github:numtide/treefmt-nix";
      inputs.nixpkgs.follows = "nixpkgs";
    };

    git-hooks-nix = {
      url = "github:cachix/git-hooks.nix";
      inputs.nixpkgs.follows = "nixpkgs";
    };

    nixpkgs-esp-dev = {
      url = "github:mirrexagon/nixpkgs-esp-dev";
      inputs.nixpkgs.follows = "nixpkgs";
    };
  };

  outputs =
    inputs@{
      flake-parts,
      treefmt-nix,
      git-hooks-nix,
      nixpkgs-esp-dev,
      ...
    }:
    flake-parts.lib.mkFlake { inherit inputs; } {
      systems = [ "x86_64-linux" ];

      imports = [
        treefmt-nix.flakeModule
        git-hooks-nix.flakeModule
      ];

      perSystem =
        { config, pkgs, ... }:
        {
          treefmt = {
            projectRootFile = "flake.nix";

            programs = {
              nixfmt.enable = true;

              clang-format = {
                enable = true;
                package = pkgs.clang-tools;
              };
            };
            settings.formatter.clang-format.options = [
              "--style=file"
            ];

            settings.excludes = [
              "*.lock"
              ".git/**"
              "firmware/build/**"
              "firmware/managed_components/**"
            ];
          };

          pre-commit = {
            check.enable = false;

            settings.hooks = {
              treefmt.enable = true;
            };
          };

          packages = {
            web = pkgs.stdenvNoCC.mkDerivation (finalAttrs: {
              pname = "airmonitor-web";
              version = "0.1.0";
              src = ./web;

              nativeBuildInputs = [
                pkgs.nodejs-slim_24
                pkgs.pnpmConfigHook
                pkgs.pnpm
                pkgs.makeBinaryWrapper
              ];

              pnpmDeps = pkgs.fetchPnpmDeps {
                inherit (finalAttrs) pname version src;
                fetcherVersion = 2;
                hash = "sha256-y/Cbx5XuJfkd2FD5DnO4vURbzYh2qYgcOH0m8/W5/Jo=";
              };

              buildPhase = ''
                runHook preBuild
                pnpm build
                runHook postBuild
              '';

              installPhase = ''
                runHook preInstall
                mkdir -p $out/lib/airmonitor-web $out/bin
                cp -r dist/server.mjs dist/public $out/lib/airmonitor-web/
                makeWrapper ${pkgs.lib.getExe pkgs.nodejs-slim_24} $out/bin/airmonitor-web \
                  --add-flags "$out/lib/airmonitor-web/server.mjs"
                runHook postInstall
              '';

              meta.mainProgram = "airmonitor-web";
            });
            default = config.packages.web;
          };

          devShells.default = pkgs.mkShell {
            name = "airmonitor";

            inputsFrom = [
              nixpkgs-esp-dev.devShells.${pkgs.stdenv.hostPlatform.system}.esp-idf-full
              config.pre-commit.devShell
            ];

            packages = [
              config.treefmt.build.wrapper
            ];
          };
        };
    };
}
