pipeline {
    agent {
        label 'docker'
    }
    
    triggers {
        GenericTrigger(
            genericVariables: [
                [key: 'WEBHOOK_REF', value: '$.ref'],
                [key: 'WEBHOOK_REPO', value: '$.repository.full_name'],
                [key: 'WEBHOOK_COMMIT', value: '$.after'],
                [key: 'WEBHOOK_PUSHER', value: '$.pusher.name'],
                [key: 'WEBHOOK_TAG', value: '$.ref', regexpFilter: 'refs/tags/'],
                [key: 'WEBHOOK_BRANCH', value: '$.ref', regexpFilter: 'refs/heads/']
            ],
            causeString: 'Triggered by webhook from $WEBHOOK_PUSHER',
            token: 'cercalia-sdk-ts-webhook-token',
            printContributedVariables: true,
            printPostContent: true,
            regexpFilterText: '$WEBHOOK_REF',
            regexpFilterExpression: '^(refs/heads/.*|refs/tags/v.*)$'
        )
    }
    
    options {
        timestamps()
        disableConcurrentBuilds()
    }
    
    environment {
        CERCALIA_API_KEY = credentials('cercalia-api-key')
        GIT_TAG = "${env.WEBHOOK_TAG ?: ''}"
        GIT_BRANCH = "${env.WEBHOOK_BRANCH ?: ''}"
    }
    
    stages {
        stage('Build and Test') {
            agent {
                docker {
                    image 'node:24-slim'
                    label 'docker'
                    args '-u root'
                }
            }
            stages {
                stage('Install Dependencies') {
                    steps {
                        sh 'npm ci'
                    }
                }
                
                stage('Lint') {
                    steps {
                        sh 'npm run lint'
                    }
                }
                
                stage('Type Check') {
                    steps {
                        sh 'npm run typecheck'
                    }
                }
                
                stage('Test') {
                    steps {
                        sh 'npm test'
                    }
                }
                
                stage('Build') {
                    steps {
                        sh 'npm run build'
                    }
                }
            }
        }
        
        stage('Publish to npm') {
            when {
                allOf {
                    expression {
                        // Comprueba si es un tag que empieza con 'v' desde el webhook
                        return (env.WEBHOOK_TAG ?: env.GIT_TAG ?: '').startsWith('v')
                    }
                }
            }
            agent {
                docker {
                    image 'node:24-slim'
                    label 'docker'
                    args '-u root'
                }
            }
            steps {
                withCredentials([
                    string(credentialsId: 'cercalia-npmjs-token', variable: 'NPM_TOKEN')
                ]) {
                    sh '''#!/bin/bash
                        set -e  # Exit on error
                        set +x  # Don't show credentials

                        echo "========================================"
                        echo "  Publishing @cercalia/sdk to npm"
                        echo "========================================"
                        echo ""

                        # Step 1: Configure npm authentication
                        echo "[1/4] Configuring npm authentication..."
                        echo "//registry.npmjs.org/:_authToken=${NPM_TOKEN}" > ~/.npmrc
                        echo "registry=https://registry.npmjs.org/" >> ~/.npmrc
                        echo "npm configured"
                        echo ""

                        # Step 2: Clean and install dependencies
                        echo "[2/4] Installing dependencies..."
                        npm ci --silent
                        echo "Dependencies installed"
                        echo ""

                        # Step 3: Build the package
                        echo "[3/4] Building package..."
                        npm run build
                        echo "Build successful"
                        echo ""

                        # Step 4: Get package info
                        PACKAGE_NAME=$(node -p "require('./package.json').name")
                        PACKAGE_VERSION=$(node -p "require('./package.json').version")

                        echo "[4/4] Publishing to npm..."
                        echo "  Package: ${PACKAGE_NAME}"
                        echo "  Version: ${PACKAGE_VERSION}"
                        echo ""

                        if npm publish --access public 2>&1; then
                            echo ""
                            echo "========================================"
                            echo "  ✓ Successfully published to npm!"
                            echo "========================================"
                            echo ""
                            echo "  Package: ${PACKAGE_NAME}@${PACKAGE_VERSION}"
                            echo "  URL: https://www.npmjs.com/package/${PACKAGE_NAME}"
                            echo ""
                            
                            # Verify publication
                            sleep 2
                            PUBLISHED_VERSION=$(npm view ${PACKAGE_NAME} version 2>/dev/null || echo "")
                            if [ "$PUBLISHED_VERSION" == "$PACKAGE_VERSION" ]; then
                                echo "✓ Verified on npm registry"
                            fi
                        else
                            echo ""
                            echo "✗ Publication failed"
                            exit 1
                        fi

                        echo ""
                        echo "========================================"
                        echo "Done!"
                        echo "========================================"
                    '''
                }
            }
        }
    }
    
    post {
        always {
            cleanWs()
        }
    }
}
